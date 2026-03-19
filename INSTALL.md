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
hio switch <id>      # select a board
hio logout
```

## Shell prompt integration

Show the current board in your prompt with `hio on`, hide it with `hio off`.

**bash** — run once to install:
```bash
cat >> ~/.bashrc << 'EOF'
hio_board() { b=$(command hio current 2>/dev/null); [ -n "$b" ] && echo "($b) "; }
hio() {
  if [ "$1" = "on" ]; then
    PS1_ORIG="${PS1_ORIG:-$PS1}"
    PS1='\u@\h:~$(hio_board)\$ '
  elif [ "$1" = "off" ]; then
    PS1="${PS1_ORIG:-$PS1}"
  else
    command hio "$@"
  fi
}
EOF
source ~/.bashrc
```

**zsh** — run once to install:
```zsh
cat >> ~/.zshrc << 'EOF'
hio_board() { b=$(command hio current 2>/dev/null); [ -n "$b" ] && echo "($b) "; }
hio() {
  if [ "$1" = "on" ]; then
    PS1_ORIG="${PS1_ORIG:-$PROMPT}"
    PROMPT='%n@%m:~$(hio_board)%% '
  elif [ "$1" = "off" ]; then
    PROMPT="${PS1_ORIG:-$PROMPT}"
  else
    command hio "$@"
  fi
}
EOF
source ~/.zshrc
```

Then toggle with:
```bash
hio on   # show board in prompt
hio off  # hide it
```

Your prompt will look like:

```
vidar@hostname:~(Design) $
```
