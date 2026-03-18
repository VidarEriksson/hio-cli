# Installing hio

**Requires Node.js** — download it at [nodejs.org](https://nodejs.org) if you don't have it.

```bash
node -v  # should print a version number
```

## Install

```bash
git clone https://github.com/YOUR_USERNAME/YOUR_REPO.git
cd hio-cli
npm install
npm run build
npm link
```

After that, `hio` is available globally.

## Connect to the backend

```bash
hio set remote https://your-backend-url.com
```

## Log in

```bash
hio login
```

## Usage

```bash
hio me               # show your account
hio boards           # list boards
hio logout

```
