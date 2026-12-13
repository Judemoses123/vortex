# Vortex

A video platform built as Spring Boot microservices with a React client. You can upload a video, it gets transcoded to 1080p, 720p and 360p, and it plays back as an adaptive HLS stream. There are channels, watch history with continue watching, view counts and recommendations.

Live: https://vortex-videos.duckdns.org

## How it fits together

```
                      React client
                           |
                     Gateway (JWT)  <-->  Eureka
                           |
   +--------+--------+-----+------+--------+----------------+
   |        |        |            |        |                |
  user    upload    video       watch   recommendation      |
            |        ^                                      |
            |  Kafka |  status updates                      |
            v        |                                      |
         encoder --> splitter                               |
            \          /                                    |
       object storage (S3 API)  <---------------------------+
```

| Service | What it does |
|---|---|
| `eureka-service` | Service discovery |
| `gatewayMicroservice` | Single entry point, checks the JWT and routes to the services |
| `userMicroservice` | Sign up, login, channels and profile pictures |
| `uploadMicroservice` | Starts a multipart upload and hands out presigned URLs for each part |
| `videoMicroservice` | Video details, processing status and the list of resolutions |
| `encoderMicroservice` | Transcodes the original to 1080p, 720p and 360p with FFmpeg |
| `splitterMicroservice` | Cuts each resolution into 10 second HLS segments and writes the master playlist |
| `watchService` | Views, watch history and continue watching |
| `recommendationService` | Videos to show on the home page and next to the player |

### Upload flow

1. The client asks the upload service to start an upload and gets presigned URLs.
2. The browser sends the file straight to storage in 10 MB parts, so the video never goes through the backend.
3. When all parts are done, the upload service completes the upload and puts a message on `video-encode-topic`.
4. The encoder downloads the original, makes the three resolutions, uploads them and puts a message on `video-split-topic`.
5. The splitter turns each resolution into HLS segments and a playlist, then writes a `master.m3u8` that lists all of them.
6. The video service is told about each step, so the client can show progress. The player streams the HLS files straight from storage.

## Tech

- **Backend:** Java 17, Spring Boot, Spring Cloud Gateway, Eureka, Spring Data JPA, Flyway, MySQL, Kafka, AWS SDK (S3 API), FFmpeg
- **Frontend:** React, TypeScript, Redux Toolkit, Tailwind, MUI, hls.js
- **Infra:** Docker Compose, SeaweedFS (S3 compatible storage), Caddy, an Oracle Cloud ARM server

## Running it locally

You need Docker. FFmpeg is already inside the encoder and splitter images. Storage can be any S3 compatible store (AWS S3, SeaweedFS, MinIO); set `S3_ENDPOINT` to it, or leave it empty for AWS.

```bash
cd server
cp .env.example .env.dev      # then fill in your own values
docker compose up -d
```

The gateway is on `http://localhost:8080`. Adminer (to look at the database) is on `http://localhost:8088`.

For the client:

```bash
cd client
npm install
npm start
```

The API address is set in `client/src/utils/api.ts`. Switch it to `http://localhost:8080/api` when running the backend locally.

## Deployment

It runs on a single Oracle Cloud ARM server. `docker-compose.oracle.yml` builds every service for ARM, adds SeaweedFS for storage and the client, and keeps all of it off the public ports. Caddy (`vortex.caddy`) handles HTTPS and sends `/api` to the gateway, `/newtube-videos` to storage and everything else to the client.

```bash
cd server
docker compose -f docker-compose.yml -f docker-compose.oracle.yml up -d --build
```

It started out on AWS (S3 and CloudFront) and moved here; the code only needed the storage endpoint to become configurable.

## Notes

- The bucket is called `newtube-videos`. NewTube was the project's working name.
- Each service has its own Dockerfile. `docker-compose.yml` uses the images from Docker Hub for most services; uncomment the `build:` lines to build them from source instead.
