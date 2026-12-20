# Native OIDC behind LAN HTTPS

Use this Compose override with the existing Bambuddy service named `bambuddy`. It preserves the base image, database configuration and data volumes. The backend HTTP listener moves to host loopback. A separate Caddy service binds the LAN address and redirects the old HTTP entry point to HTTPS. The TLS certificate must cover that address and be trusted by clients.

Supply these Compose values from your private deployment environment.

| Variable | Value |
| --- | --- |
| `BAMBUDDY_LAN_HOST` | The LAN IP address or DNS name covered by the TLS certificate |
| `BAMBUDDY_HTTP_PORT`, `BAMBUDDY_HTTPS_PORT` | The legacy and canonical ports, both non-default |
| `BAMBUDDY_UPSTREAM_PORT` | A free loopback-only port on the Docker host |
| `BAMBUDDY_PROXY_PEER_IP` | The exact network gateway seen by the app from host loopback |
| `BAMBUDDY_OIDC_ISSUER`, `BAMBUDDY_OIDC_CLIENT` | The exact HTTPS discovery issuer and the registered client ID |
| `BAMBUDDY_OIDC_DISPLAY_NAME` | Optional provider button text, defaults to Passport |
| `BAMBUDDY_OIDC_ENV_FILE` | A mode-0600 file defining `BAMBUDDY_OIDC_CLIENT_SECRET` |
| `BAMBUDDY_INGRESS_IMAGE` | A trusted Caddy 2 image, preferably pinned by digest |
| `BAMBUDDY_CADDYFILE`, `BAMBUDDY_TLS_CERT`, `BAMBUDDY_TLS_KEY` | Absolute paths on the Docker host |

1. Register a confidential OIDC client for authorization code flow with PKCE S256, scopes `openid email profile`, and the exact redirect URI `https://<LAN host>:<HTTPS port>/api/v1/auth/oidc/callback`. If the identity provider requires a web origin, set it to the exact HTTPS origin. Configure a verified `email` claim. Store the client secret and TLS private key outside the checkout.
2. Back up the database. Use the existing Compose project name and start only the `bambuddy` service with the override. Keep ingress stopped while configuring access. Check that the old LAN backend port is closed and the replacement backend listener is loopback-only.
3. Enable native Bambuddy authentication if necessary and establish a local recovery admin through the native setup flow. Sign in over loopback, set **External URL** to the HTTPS origin, and set the pre-approved Bambuddy user's email to their exact verified identity-provider address. Keep local recovery access available. The native provider links pre-enrolled accounts by verified email and disables automatic account creation.
4. Confirm the native auth status, an anonymous denial from a protected endpoint, and the OIDC authorization request's issuer, client ID, redirect URI and S256 challenge method. Start the `bambuddy-ingress` service after these checks. Verify the legacy redirect, HTTPS certificate, canonical Host and cross-origin auth rejection, and sign in with the pre-enrolled account.
