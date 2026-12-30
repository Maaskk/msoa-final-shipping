# MSOA Lab 9 · Shipping

Mohamed Amine Karany

Independent Node 24 build context. Run docker build -t msoa-lab9-shipping:local . from this folder. The group launcher creates the runtime identity and starts dependencies. Run node tools/prepare.mjs followed by docker compose up --build -d from the team directory. Do not distribute generated keys.

The service uses mTLS on port 9443 within the Compose network. See the group report for route permissions and recorded checks.
