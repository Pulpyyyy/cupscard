# CUPS Card

A Home Assistant Lovelace card for your printers: status and problems, print jobs, ink / toner levels and smart-plug power. It reads two sources, side by side:

- the **[CUPS Print Server](https://github.com/xsasx/home-assistant-cups-print-server)** integration (`cups_print_server`, HACS): every queue of your CUPS servers;
- the **[SP 211 Printer Application](https://github.com/Pulpyyyy/ricoh-sp211-printer-app)** (`sp211-printer-app`) over MQTT: a Ricoh SP 211 on USB, with its page counter, paper feed errors and its own test pages.

No build step, no dependency, English & French, visual editor included.

![CUPS Card — light and dark themes](.img/screenshot.png)

*Preview generated from [tools/preview.html](tools/preview.html) with fake printers: five CUPS queues and an SP 211 over MQTT, the dark copy with the plug settings and the counters opened (no Home Assistant needed).*

## Features

- **Auto-discovery** of every CUPS queue (one Home Assistant device per queue), grouped by CUPS server, and of every SP 211 printer application published over MQTT.
- **Status**: Ready, Printing, Paused, Stopped, Powered off (smart plug off), Unreachable, *Waiting for printer* (jobs queued while the printer is off). A USB printer that cannot be probed is shown *Unreachable* when CUPS reports it offline.
- **What is wrong, in plain words**: CUPS `printer-state-reasons` translated ("Paper jam", "Out of paper", "Cover open"…), with their severity, plus the CUPS status message when something needs attention. A queue that **rejects new jobs** is flagged as an error.
- **Ink / toner levels**, found automatically on the printer: CUPS colours (multi-colour cartridges drawn as bands), low and waste thresholds from CUPS, drums and maintenance boxes drawn neutral. A low supply turns the LED orange without repeating it as a text alert.
- **Current job** drawn as a sheet of paper (queued jobs pile up behind it): name, job state, printed pages.
- **Last job** with its time, and in red when it failed or was canceled.
- **Counters and test pages**, on demand behind a small info button on the printer's line, so they never get in the way: lifetime page counter, paper feed errors, printer firmware, and buttons that print the printer's test page or maintenance page. A press asks first, because it uses paper: a framed row "Print a test page?" with **Print** and **Cancel** (Escape cancels, and the question goes away after 10 s), then the card says the page is on its way. If the printer is off, the application switches it on and prints when it answers.
- **Smart-plug control**, top right of what it powers, when a plug is configured in the integration:
  - the integration has **one plug per CUPS server** (it copies the same switches onto every queue), so the card puts **one control on the server's line** ("Plug shared by N printers") instead of a misleading button on each printer;
  - a round power button (44 px) that says the plug's state by itself: outlined when off, green when on, blue while its printers print;
  - a **ring around the button counts down** to the automatic power-off and turns orange in the last minute; it turns while a command waits for Home Assistant, and pulses orange when jobs wait for a plug that will not switch itself on;
  - a chip next to it gives the figure ("11 min", "Auto", "Manual") and opens the settings: *automatic power on*, *automatic power off* and its delay, changed in place with − and + along useful values (5, 10, 15, 30 min, 1 h, 2 h…) and sent once you stop tapping;
  - cutting a plug while a printer is busy asks first, in a row under the button ("Jobs are in progress. Turn the plug off?") that a double tap cannot answer.
- **One fact, one place**: the state and the first problem sit under the printer's name ("Stopped · Paper jam"), a powered-off printer is dimmed rather than given a second icon, and the summary only counts alerts.
- **Stopped queue**: an "Open in CUPS" link to the queue's web page (or the printer application's web page), the only place some problems can be fixed.
- **Unavailable printer**: says which part is silent (the print server, or sp211-printer-app and its MQTT broker).
- Switches are driven with explicit on/off calls and stay "in progress" until Home Assistant confirms, so a second tap cannot undo the first one.
- Status text colours are darkened for contrast (≥ 4.5:1 on default themes); the vivid colours are kept for the LED and the sheet.
- Click on any element to open the corresponding more-info dialog.
- **Entity-first card picker** (Home Assistant 2026.6+): pick any entity of a CUPS Print Server printer in *Add card* and the card is suggested ready-made for *this printer*, *all printers of its CUPS server*, or *all CUPS printers*.

## Requirements

At least one of the two sources below.

### CUPS Print Server

Home Assistant with the **CUPS Print Server** integration, in a version that includes:

- translation keys on every entity ([#1](https://github.com/xsasx/home-assistant-cups-print-server/pull/1)),
- supply level sensors ([#2](https://github.com/xsasx/home-assistant-cups-print-server/pull/2)),
- the reachability sensor attached to the printer device ([#4](https://github.com/xsasx/home-assistant-cups-print-server/pull/4)),
- the *Problem* binary sensor and the `state_reasons` / `state_message` / `accepting_jobs` attributes ([#5](https://github.com/xsasx/home-assistant-cups-print-server/pull/5)).

### SP 211 Printer Application (MQTT)

- `sp211-printer-app` with MQTT enabled, pointed at the same broker as Home Assistant's MQTT integration. It publishes its entities by MQTT discovery: one device "SP211" (manufacturer Ricoh, model SP 211). Each entity carries its role in a `printer_role` attribute, since MQTT discovery has no translation keys; the card uses that attribute, so renaming the entities is safe.
- For the plug: the blueprint `homeassistant/blueprints/sp211_power.yaml` of the [ricoh-sp211-printer-app](https://github.com/Pulpyyyy/ricoh-sp211-printer-app) repository. It links the printer application's *Power* switch with your real plug (any `switch` entity). Until it is set up, the printer application reports its power switch as not linked and the card shows no plug control for that printer.

The printer application decides when to switch the plug on (a job arrives while the printer is off) and off (after the idle delay); the blueprint only carries that to the plug, both ways.

## Installation

**HACS** → ⋮ → Custom repositories → add this repository (category *Dashboard*) → install.

**Manual**: copy `dist/cups-card.js` to `/config/www/` and add the resource `/local/cups-card.js` (type *JavaScript module*).

## Configuration

Minimal — every queue of every CUPS Print Server entry is shown:

```yaml
type: custom:cups-card
```

Full example:

```yaml
type: custom:cups-card
title: Imprimantes
sort: severity
printers:
  - sensor.ricoh_sp211_status           # any entity of the printer's device
  - 3f1c0e9b4d2a8c7e6f5a4b3c2d1e0f9a    # or a device id (what the visual editor stores)
  - device: 9a8b7c6d5e4f3a2b1c0d9e8f7a6b5c4d
    name: Epson salon
    icon: mdi:printer-3d-nozzle
    markers:                            # replaces the supplies found on the device
      - sensor.epson_et_2850_black_ink
      - entity: sensor.epson_et_2850_cyan_ink
        name: Cyan
        color: "#00bcd4"
        low_level: 20
  - device: 5e4f3a2b1c0d9e8f7a6b5c4d3e2f1a0b
    image: /local/printers/sp211.png     # picture instead of the icon
```

### Card options

| Option | Default | Description |
|---|---|---|
| `title` | `Printers` | Header title (`""` hides it) |
| `printers` | *all printers found* | Printers to show: device id, entity id, or object (see below) |
| `exclude` | `[]` | Device or entity ids ignored by auto-discovery |
| `show_header` | `true` | Title and summary |
| `show_summary` | `true` | Number of alerts next to the title |
| `show_details` | `false` | Printer model under the state, when it says more than the name |
| `show_job` | `true` | Current job |
| `show_last_job` | `true` | Last job and its time |
| `show_power` | `true` | Plug control (one per CUPS server) and its settings |
| `show_maintenance` | `true` | Small info button on the printer's line opening its counters and test pages, when it has any (SP 211) |
| `confirm_power_off` | `true` | Ask before cutting a plug while one of its printers is printing or has queued jobs |
| `compact` | `false` | Denser layout (hides model, last job, CUPS message, counters and test pages; the plug button stays) |
| `sort` | `none` | `none`, `name` or `severity` (problems first) |
| `low_level` | `10` | Low threshold (%) when a supply sensor gives none |

### Printer options

| Option | Description |
|---|---|
| `device` / `entity` | Device id, or any entity of the printer's device (one is required) |
| `name` | Display name (default: device name, underscores of a queue name shown as spaces) |
| `icon` | Fixed icon (default: printer) |
| `image` | Picture shown instead of the icon: `/local/…`, `http(s)://…` or `data:image/…`. Shown at 44 px (36 px in compact mode), the height of the printer's line: a square PNG with a transparent background, about 88 × 88 px for sharp screens, reads best. Falls back to the icon if it does not load. |
| `markers` | Consumable bars to show instead of the supply sensors found on the device: entity id or `{entity, name, color, low_level, high_level}`. `[]` hides them. |

## About ink / toner levels

CUPS knows consumable levels **only when the printer driver or backend reports them**, typically driverless IPP Everywhere / AirPrint printers or network printers queried over SNMP. Supply sensors are created by the integration as soon as CUPS reports them, often after the first job, and the card picks them up without reloading. A printer whose driver reports nothing simply has no bars.
