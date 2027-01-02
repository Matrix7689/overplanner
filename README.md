# Overplanner

A self-hosted task and notes app, built as an alternative to Google Keep. It runs on your own computer, keeps your data in plain files, and lets you add to it from your phone.

## Screenshots

### Web app

![Dashboard with the Grid layout](docs/Screenshot_4.png)

### Mobile app

<img src="docs/Screenshot_12.png" alt="Home on a phone" width="260"> <img src="docs/Screenshot_16.png" alt="Agenda on a phone" width="260"> <img src="docs/Screenshot_13.png" alt="Adding a task on a phone" width="260">

<details>
<summary><strong>View more screenshots</strong></summary>

#### Dashboard: Compact list

![Dashboard with the Compact list layout](docs/Screenshot_14.png)

#### Dashboard: Agenda

![Dashboard with the Agenda layout](docs/Screenshot_15.png)

#### Task editor

![Task editor](docs/Screenshot_9.png)

#### Category page

![Category page with tasks and notes](docs/Screenshot_1.png)

#### Calendar

![Calendar](docs/Screenshot_8.png)

#### Results

![Results](docs/Screenshot_7.png)

#### Search

![Search](docs/Screenshot_6.png)

#### Inbox

![Inbox](docs/Screenshot_5.png)

#### Lists

![Watch List](docs/Screenshot_10.png)

#### Settings

![Settings](docs/Screenshot_3.png)

#### More of the mobile app

<img src="docs/Screenshot_17.png" alt="Inbox on a phone" width="260"> <img src="docs/Screenshot_18.png" alt="Category page on a phone" width="260"> <img src="docs/Screenshot_19.png" alt="Settings on a phone" width="260">

#### Phone capture app

<img src="docs/Screenshot_11.png" alt="Phone capture app" width="260">

</details>

## Features

- Tasks with due dates, notes, checklists and pins
- Categories and lists with their own icons and colors, suggested as you type or picked with `@`
- A dashboard with three layouts: a grid of cards, an agenda by due date, or a compact list. Drag cards and rows to reorder them
- Progress charts with streaks and an optional weekly goal
- Go through the Inbox or old tasks one card at a time
- A calendar and search across everything (`Ctrl+K`)
- Undo after completing, archiving, deleting or filing something
- Light and dark modes, color themes you can change, and a choice of fonts
- A phone view with swipe actions that you can add to your home screen, and a separate capture app that works offline
- Automatic backups to any folder, including Google Drive
- Import from Google Keep and WhatsApp

## Install

You need [Git](https://git-scm.com/downloads) and [Node.js](https://nodejs.org) 22.12 or newer (20.19 or newer also works).

**1. Download the code**

```bash
git clone https://github.com/Matrix7689/overplanner.git
cd overplanner
```

**2. Install what it needs**

```bash
npm install
```

**3. Build and start it**

```bash
npm run build
npm start
```

**4. Open the app**

Go to [http://localhost:3030](http://localhost:3030). To stop it, press `Ctrl+C` in the terminal.

Your data is saved in a `data/` folder, created the first time it runs. It starts with a standard set of categories, which you can change in **Settings > Categories**.

## Optional setup

### Keep it running (Windows)

This starts Overplanner whenever you sign in to Windows and restarts it if it crashes. Run it once, after `npm run build`:

```bash
powershell -ExecutionPolicy Bypass -File scripts\install-autostart.ps1
```

### Use it on your phone

Your phone and computer connect privately through [Tailscale](https://tailscale.com), so nothing is exposed to the internet.

1. Install [Tailscale](https://tailscale.com/download) on both, and sign in to the same account.
2. In the [Tailscale admin console](https://login.tailscale.com/admin/dns), turn on **MagicDNS** and **HTTPS Certificates**.
3. With Overplanner running, run this on your computer:

   ```bash
   tailscale serve --bg 3030
   ```

4. On your phone, open `https://<pc-name>.<tailnet>.ts.net/capture/` in Chrome and choose **Add to Home screen**. This is Capture: quick adding that works offline. Use Chrome, because Firefox can't add it to Android's share menu.
5. Then open the same address without `/capture/`, in Chrome or Firefox, and add that too. This is the full app, and it needs your computer to be on.

If you use one browser for both, add Capture first, or it may not be offered. If you then remove one of them, don't clear the site's data, or items waiting in Capture are lost.

### Back up your data

In **Settings > Backup**, choose a folder. A Google Drive for desktop folder also keeps a copy in the cloud.

### Import from Google Keep and WhatsApp

Follow [docs/IMPORTING.md](docs/IMPORTING.md).

### Smarter suggestions

Suggestions use keyword rules out of the box. For AI suggestions from [TypeSafe AI](https://typesafe.ai), copy `.env.example` to `.env`, add your key as `JEV_API_KEY`, and restart. The text you're classifying is then sent to their service.

## Update

Stop the app, then run:

```bash
git pull
npm install
npm run build
npm start
```

## Develop

Stop the app first, because this uses the same port:

```bash
npm run dev
```

Then open [http://localhost:5173](http://localhost:5173).

Before sending a change, run the type check and the tests:

```bash
npm run typecheck
npm test
```

## Learn more

- [Technical details](docs/DETAILS.md): the phone view, how classification and backups work, data files and the API
- [Importing](docs/IMPORTING.md): from Google Keep and WhatsApp
- [Changelog](CHANGELOG.md)

## Credits

The checkboxes, switches, segmented controls, sliders, tooltips, menu highlight,
shiny buttons, branch lines, fiber background, card glow, rolling numbers, progress
marks, loader, daily chart, goal gauge, `@` list and completion burst are adapted from [ReactBits](https://reactbits.dev) by
[David Haz](https://github.com/DavidHDev).

## License

[MIT](LICENSE), except `src/ui/reactbits/`, which holds components from
[ReactBits](https://reactbits.dev) under
[MIT + Commons Clause](src/ui/reactbits/LICENSE.md).
