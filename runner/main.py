import json
import math
import os
import selectors
import subprocess
import threading
import time
import urllib.error
import urllib.request

from fastapi import FastAPI, Header, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from challenges import P, public_problem

app = FastAPI(title='RoboCode Python Judge', version='1.0.0')
origins = [item.strip() for item in os.getenv('CORS_ORIGINS', 'http://localhost:3000').split(',') if item.strip()]
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_credentials=True,
                   allow_methods=['GET', 'POST'], allow_headers=['Content-Type', 'Authorization'])
MODE = os.getenv('RUNNER_MODE', 'container').lower()
TIMEOUT = max(1, min(15, int(os.getenv('RUNNER_TIMEOUT_SECONDS', '5'))))
MEMORY = os.getenv('RUNNER_MEMORY_LIMIT', '128m')
IMAGE = os.getenv('RUNNER_IMAGE', 'robocode-python-runner:latest')
RUN_SLOTS = threading.BoundedSemaphore(4)
RATE_LOCK = threading.Lock()
RUN_TIMES = {}
RATE_LIMIT = 30
RATE_WINDOW_SECONDS = 60


class RunRequest(BaseModel):
    challenge_id: str = Field(min_length=1, max_length=100)
    code: str = Field(min_length=1, max_length=20000)
    submit: bool = False


@app.get('/health')
def health():
    return {'status': 'ok', 'mode': MODE, 'secure_execution': MODE == 'container'}


@app.get('/api/challenges/{challenge_id}')
def challenge(challenge_id: str):
    if challenge_id not in P:
        raise HTTPException(404, 'Challenge not found')
    return public_problem(challenge_id)


def make_script(code, function_name, args):
    """The untrusted process receives one input only; expected values stay in this API process."""
    source_literal = json.dumps(code)
    function_literal = json.dumps(function_name)
    args_literal = json.dumps(args, separators=(',', ':'))
    return f'''import json, os, sys
encode = json.dumps
write = os.write
source = {source_literal}
function_name = {function_literal}
args = json.loads({json.dumps(args_literal)})
scope = {{'__builtins__': __builtins__}}
try:
    exec(compile(source, 'solution.py', 'exec'), scope, scope)
    function = scope.get(function_name)
    if not callable(function):
        raise ValueError('Define the required function: ' + function_name)
    value = function(*args)
    write(1, ('ROBOCODE_VALUE:' + encode(value, allow_nan=False) + '\\n').encode())
except BaseException as error:
    write(1, ('ROBOCODE_ERROR:' + str(error)[:200] + '\\n').encode())
    sys.exit(2)
'''


def execute(script, timeout_seconds):
    if MODE == 'local-dev':
        # Explicitly unsafe: useful only for trusted local development, never for a public service.
        command = ['python3', '-I', '-c', script]
        env = {'PATH': '/usr/local/bin:/usr/bin:/bin', 'PYTHONIOENCODING': 'utf-8'}
    elif MODE == 'container':
        command = [
            'docker', 'run', '--pull=never', '--rm', '-i', '--network', 'none', '--read-only',
            '--memory', MEMORY, '--cpus', '0.5', '--pids-limit', '32', '--user', '65534:65534',
            '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges',
            '--tmpfs', '/tmp:rw,noexec,nosuid,nodev,size=16m', IMAGE,
            'timeout', '--signal=KILL', f'{timeout_seconds:.2f}s', 'python', '-I', '-c', script,
        ]
        env = {'PATH': os.getenv('PATH', '/usr/bin:/bin')}
        if os.getenv('DOCKER_HOST'):
            env['DOCKER_HOST'] = os.environ['DOCKER_HOST']
    else:
        raise HTTPException(503, 'RUNNER_MODE must be container or local-dev')

    process = None
    try:
        process = subprocess.Popen(command, stdout=subprocess.PIPE, stderr=subprocess.PIPE, env=env)
        selector = selectors.DefaultSelector()
        for stream in (process.stdout, process.stderr):
            selector.register(stream, selectors.EVENT_READ)
        output = {process.stdout: bytearray(), process.stderr: bytearray()}
        deadline = time.monotonic() + timeout_seconds + 2
        output_limit = 65536
        while selector.get_map():
            remaining = deadline - time.monotonic()
            events = selector.select(remaining) if remaining > 0 else []
            if not events:
                raise subprocess.TimeoutExpired(command, timeout_seconds)
            for key, _ in events:
                chunk = os.read(key.fd, 8192)
                if not chunk:
                    selector.unregister(key.fileobj)
                    continue
                buffer = output[key.fileobj]
                if len(buffer) + len(chunk) > output_limit:
                    raise HTTPException(413, 'Program output exceeded the 64 KB limit.')
                buffer.extend(chunk)
        return subprocess.CompletedProcess(command, process.wait(),
            output[process.stdout].decode(errors='replace'), output[process.stderr].decode(errors='replace'))
    except FileNotFoundError:
        raise HTTPException(503, 'Docker is unavailable. Build the runner image, or use RUNNER_MODE=local-dev for trusted code on localhost only.')
    finally:
        if process and process.poll() is None:
            process.kill()
            process.wait()


def authenticate(token):
    url = os.getenv('SUPABASE_URL')
    key = os.getenv('SUPABASE_ANON_KEY') or os.getenv('NEXT_PUBLIC_SUPABASE_ANON_KEY')
    if not url or not key:
        raise HTTPException(503, 'Supabase authentication is not configured for solution submissions.')
    request = urllib.request.Request(url.rstrip('/') + '/auth/v1/user',
        headers={'apikey': key, 'Authorization': 'Bearer ' + token})
    try:
        with urllib.request.urlopen(request, timeout=5) as response:
            user = json.loads(response.read())
        if not user.get('id'):
            raise HTTPException(401, 'Sign in before submitting a solution.')
        return user['id']
    except urllib.error.HTTPError:
        raise HTTPException(401, 'Your session is invalid or expired. Sign in again.')
    except urllib.error.URLError:
        raise HTTPException(503, 'Could not validate your Supabase session.')


def persist_submission(user_id, request, result):
    url = os.getenv('SUPABASE_URL')
    key = os.getenv('SUPABASE_SERVICE_ROLE_KEY')
    if not url or not key:
        raise HTTPException(503, 'Supabase service credentials are missing; judged submissions cannot be saved.')
    easy = {'vector-operations', 'rotation-matrix-2d', 'forward-kinematics-2-link', 'detect-singularities',
            'kinetic-energy', 'potential-energy', 'kalman-filter-1d'}
    xp = 50 if request.challenge_id in easy else 150 if request.challenge_id == 'rrt-steer' else 100
    payload = {
        'p_user_id': user_id, 'p_challenge_id': request.challenge_id, 'p_source_code': request.code,
        'p_status': result['status'], 'p_passed': result['passed'], 'p_total': result['total'],
        'p_runtime_ms': result.get('runtime_ms'), 'p_xp': xp,
    }
    outgoing = urllib.request.Request(url.rstrip('/') + '/rest/v1/rpc/record_judged_submission',
        data=json.dumps(payload).encode(), headers={'apikey': key, 'Authorization': 'Bearer ' + key,
        'Content-Type': 'application/json'}, method='POST')
    try:
        with urllib.request.urlopen(outgoing, timeout=8):
            pass
    except urllib.error.URLError:
        raise HTTPException(503, 'Could not save your judged submission. Please try again.')


def close(actual, expected):
    if isinstance(actual, bool) or isinstance(expected, bool):
        return actual is expected
    if isinstance(actual, (int, float)) and isinstance(expected, (int, float)):
        return math.isclose(actual, expected, rel_tol=1e-6, abs_tol=1e-6)
    if isinstance(actual, (list, tuple)) and isinstance(expected, (list, tuple)):
        return len(actual) == len(expected) and all(close(a, b) for a, b in zip(actual, expected))
    if isinstance(actual, dict) and isinstance(expected, dict):
        return actual.keys() == expected.keys() and all(close(actual[key], expected[key]) for key in actual)
    return actual == expected


@app.post('/api/run')
def run(request: RunRequest, client_request: Request, authorization: str | None = Header(default=None)):
    ip = client_request.client.host if client_request.client else 'unknown'
    now = time.monotonic()
    with RATE_LOCK:
        recent = [stamp for stamp in RUN_TIMES.get(ip, []) if now - stamp < RATE_WINDOW_SECONDS]
        if len(recent) >= RATE_LIMIT:
            raise HTTPException(429, 'Too many executions. Wait a minute before trying again.')
        recent.append(now)
        RUN_TIMES[ip] = recent
        if len(RUN_TIMES) > 10000:
            live = {key: [stamp for stamp in stamps if now - stamp < RATE_WINDOW_SECONDS] for key, stamps in RUN_TIMES.items()}
            live = {key: stamps for key, stamps in live.items() if stamps}
            if len(live) > 10000:
                live = dict(list(live.items())[-5000:])
            RUN_TIMES.clear()
            RUN_TIMES.update(live)
    if not RUN_SLOTS.acquire(blocking=False):
        raise HTTPException(429, 'The judge is busy. Please retry in a moment.')
    try:
        return judge(request, authorization)
    finally:
        RUN_SLOTS.release()


def judge(request: RunRequest, authorization: str | None):
    problem = P.get(request.challenge_id)
    if not problem:
        raise HTTPException(404, 'Challenge not found')
    user_id = None
    if request.submit:
        if not authorization or not authorization.lower().startswith('bearer '):
            raise HTTPException(401, 'Sign in before submitting. Public tests can run without an account.')
        user_id = authenticate(authorization.split(' ', 1)[1])

    tests = problem.public + ([dict(test, name=f'Hidden test {index + 1}') for index, test in enumerate(problem.hidden)] if request.submit else [])
    outcomes = []
    elapsed_ms = 0.0
    deadline = time.monotonic() + TIMEOUT
    execution_error = None
    for test in tests:
        remaining = deadline - time.monotonic()
        if remaining <= 0:
            execution_error = 'Execution exceeded the time limit.'
            status = 'timeout'
            break
        started = time.monotonic()
        try:
            proc = execute(make_script(request.code, problem.function, test['args']), remaining)
        except subprocess.TimeoutExpired:
            execution_error = 'Execution exceeded the time limit.'
            status = 'timeout'
            break
        elapsed_ms += (time.monotonic() - started) * 1000
        lines = proc.stdout.splitlines()
        value_line = next((line for line in reversed(lines) if line.startswith('ROBOCODE_VALUE:')), None)
        error_line = next((line for line in reversed(lines) if line.startswith('ROBOCODE_ERROR:')), None)
        if error_line:
            execution_error = error_line.removeprefix('ROBOCODE_ERROR:') or 'Your function raised an exception.'
            status = 'error'
            break
        if proc.returncode in (124, 137):
            execution_error = 'Execution exceeded the time limit.'
            status = 'timeout'
            break
        if not value_line:
            execution_error = 'Runner exited without a result.'
            status = 'error'
            break
        try:
            actual = json.loads(value_line.removeprefix('ROBOCODE_VALUE:'))
        except json.JSONDecodeError:
            execution_error = 'Your function returned a value that could not be serialized.'
            status = 'error'
            break
        outcomes.append({'name': test['name'], 'passed': close(actual, test['expected'])})

    total = len(tests)
    passed = sum(outcome['passed'] for outcome in outcomes)
    if execution_error is None:
        status = 'accepted' if passed == total else 'wrong_answer'
    result = {
        'status': status, 'passed': passed, 'total': total, 'results': outcomes,
        'runtime_ms': round(elapsed_ms, 2), 'mode': MODE,
    }
    if execution_error:
        result['error'] = execution_error
    if request.submit:
        persist_submission(user_id, request, result)
    return result
