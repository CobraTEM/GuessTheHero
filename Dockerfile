# ---- Build stage: compile checker.c into a static binary ----
FROM alpine:3.20 AS build
RUN apk add --no-cache gcc musl-dev
WORKDIR /src
COPY checker.c .
RUN gcc -std=c11 -O2 -Wall -Wextra -static -o checker checker.c

# ---- Runtime stage: only the binary, nothing else ----
FROM scratch
COPY --from=build /src/checker /checker
# Run as an unprivileged user (nobody)
USER 65534:65534
ENTRYPOINT ["/checker"]
