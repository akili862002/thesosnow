# Elysia with Bun runtime

## Getting Started

To get started with this template, simply paste this command into your terminal:

```bash
bun create elysia ./elysia-example
```

## Development

To start the development server run:

```bash
bun run dev
```

Open http://localhost:3000/ with your browser to see the result.

## Docker

#### Build docker image:

```bash
docker build -t trangtranh-api .  --platform linux/amd64
```

Note that you must include `--platform linux/amd64` when you build in Apple Silicon Mac.

#### Run docker container:

```bash
docker run -p 8080:80 trangtranh-api
```

#### Push docker image to Docker Hub:

```bash
docker tag trangtranh-api trangtranh/trangtranh-api
docker push trangtranh/trangtranh-api
```

#### Run docker container at port 8000:

```bash
docker run -d -p 8000:8000 akili862002/trangtranh-api

```
