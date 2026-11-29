# Stage 1: compile the C program
FROM gcc:14 AS build
WORKDIR /src
COPY deadlock.c .
RUN gcc -O2 -Wall -static -o deadlock deadlock.c

# Stage 2: small runtime image that holds both the binary and the source
FROM alpine:3.20
WORKDIR /app
COPY --from=build /src/deadlock /app/deadlock
COPY deadlock.c /app/deadlock.c
CMD ["/app/deadlock"]
