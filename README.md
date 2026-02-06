# mpesa-gateway
## Needs redis connection to run
## Run Command
### Locally
```
docker run --rm -it -p 3008:3008 \     
-e DOPPLER_CONFIG_DIR="/tmp/.doppler" -e  DOPPLER_TOKEN="$(doppler configs tokens create local-dev --max-age 30m --plain)" \
mpesa-gateway:v0.0.1
```
### Prod
```
docker run -e DOPPLER_TOKEN="$DOPPLER_TOKEN" mpesa-gateway:v0.0.1
```
