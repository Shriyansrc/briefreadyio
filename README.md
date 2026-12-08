# Briefreadyio

Create a minimal Vite React TypeScript app called BriefReady (a tool that turns a vague client message into a clear brief). Keep the UI to a single plain page with the title "BriefReady", no login, no database tables. Enable Lovable Cloud and the Lovable AI gateway, and add one edge function named "analyse" that takes {text: string} and returns JSON from the gateway using the default model. Do not add any other features. I will replace the front-end code by hand afterwards.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://briefreadyio.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/7a9c5592-08f0-43cc-b9c5-a3ec0ec66a7d).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
