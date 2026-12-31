# Sync for Dropper, WARD and Thread

Keep your choices the same on all your devices, through a small service on a computer of your own. Until you enter its address on a device, nothing is synced and nothing is sent.

## What you need

- A computer that is on when your devices should sync, with [Node.js](https://nodejs.org/) 20 or newer.
- A way for your devices to reach it by https, and for nobody else. [Tailscale](https://tailscale.com/) is an easy one: it gives the computer an address that only your own devices can open. The steps below use it.

## Set it up

1. Download [extrapotions-sync.mjs](https://raw.githubusercontent.com/ExtraPotions/exp-core/main/sync/extrapotions-sync.mjs) to the computer. It is one file and needs nothing else.
2. Start it with a port and a folder for the records:
   ```
   node extrapotions-sync.mjs 8443 my-sync
   ```
3. Make it reachable for your devices:
   ```
   tailscale serve --bg --https=8443 http://127.0.0.1:8443
   ```
   Tailscale shows the address, such as `https://my-pc.my-tailnet.ts.net:8443`.
4. On each device, open the menu of Dropper, WARD or Thread and enter the address under **System → Sync → Address**. A moment later it says **Synced** with the time. Tampermonkey asks once whether the script may reach that address.

To have the service start with the computer, add step 2 to its startup programs or scheduled tasks.

With another way than Tailscale, and a name such as `sync.example.com`, put that name at the end of the command in step 2. The service answers under no other name, so that no web page can lead a name of its own to it.

## What is synced

| | The same on all devices | Stays on each device |
| --- | --- | --- |
| **Dropper**, for each Twitch or Kick account | Order of the games, ignored games, finished claims; on Twitch also the channels you protect or never open | All other settings |
| **WARD** | All settings | Safe Mode, menu size |
| **Thread**, for each Reddit account | Read posts, filters, People, collections | All settings |

- The later change wins, and removing something removes it everywhere.
- A device that joins takes what the others have agreed on and adds what only it has. Every list keeps its limit, such as 200 trusted brands in WARD or 100 claims in Dropper: where the devices have more together, not all of them can stay.
- With Dropper, the device you used last earns and the others pause.
- When the service can't be reached, every device keeps working on its own and catches up later.
- **Reset All Settings** clears one device and ends Sync there. The others keep what they have.

## Who can read it

The service listens on its own computer only and has no password: whoever can open its address can read and change everything in it, reports included. Give the address to your own devices only, and never publish it on the open internet.

It keeps everything as plain text in the folder you gave it: the records, what was removed in the last 90 days, and the last report of each device. The reports are listed at `/diagnostics` behind the address. To make a copy, copy the folder; to delete everything, clear the address on your devices, stop the service and delete the folder.

## Without a service

**Sync File** in the same place does it by hand: **Export** on one device, **Merge** on the other.
