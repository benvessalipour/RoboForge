FROM python:3.12-slim
RUN useradd --uid 65534 --no-create-home --shell /usr/sbin/nologin runner
USER 65534:65534
WORKDIR /tmp
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
