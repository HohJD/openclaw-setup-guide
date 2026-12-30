# OpenClaw setup guide

An interactive walkthrough for macOS and Windows. Choose a platform, work through the setup steps and use the searchable command reference when you need a reminder.

This guide is an independent snapshot. Check commands against the [current OpenClaw documentation](https://docs.openclaw.ai/) before running them. Review downloaded scripts before execution and keep API keys out of screenshots and Git.

## Preview locally

From the repository root, run the following command with Python 3.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [the local preview](http://127.0.0.1:8000/) in a browser. Press Ctrl+C to stop the server.

The walkthrough lives in [index.html](index.html). [script.js](script.js) controls navigation and search, and [styles.css](styles.css) handles the layout.
