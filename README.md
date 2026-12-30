# Cafe Loyalty Card: free, open-source digital stamp card and loyalty program for cafes, coffee shops and tea shops, with stamps by phone number and a regulars report

[![Live demo](https://img.shields.io/badge/live%20demo-open-5b3a29?style=flat-square)](https://asimcreative.github.io/cafe-loyalty-card/) [![CI](https://github.com/asimcreative/cafe-loyalty-card/actions/workflows/ci.yml/badge.svg)](https://github.com/asimcreative/cafe-loyalty-card/actions/workflows/ci.yml) [![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](LICENSE)

Cafe Loyalty Card is a free, open-source digital stamp card for cafes and coffee shops that lets staff add a stamp for each visit by the customer's phone number, gives a free item after a set number of stamps and shows the owner who the regulars are. It runs in the browser with sample data, so you can try every screen without creating an account.

[![Watch the demo video](docs/poster.png)](https://asimcreative.github.io/cafe-loyalty-card/docs/demo.mp4)

**[Watch the demo video](https://asimcreative.github.io/cafe-loyalty-card/docs/demo.mp4)** · **[Open the live demo](https://asimcreative.github.io/cafe-loyalty-card/)** · No sign-up, no install. Sample data loads on first visit.

## Try the live demo

| Screen | What it shows | Open |
|---|---|---|
| Counter | Staff type the customer's phone number on a large number pad, add a stamp for the visit, give the free item and add new customers. | [Open](https://asimcreative.github.io/cafe-loyalty-card/demo/#/counter) |
| Customer card | The stamp card a customer opens on their phone: stamps so far, visits left to a free item and their visit history. | [Open](https://asimcreative.github.io/cafe-loyalty-card/demo/#/card?phone=0300-0000001) |
| Customers | Every card with search, filters for free items ready, regulars, new and not seen lately, editing and a CSV download. | [Open](https://asimcreative.github.io/cafe-loyalty-card/demo/#/customers) |
| Regulars report | Visits, customers who came back, free items given, busy hours, top regulars and regulars who stopped coming, for 7, 30 or 90 days. | [Open](https://asimcreative.github.io/cafe-loyalty-card/demo/#/report) |
| Settings | The cafe name, how many stamps earn a free item, the free item and its price, the currency and the waiting time between stamps. | [Open](https://asimcreative.github.io/cafe-loyalty-card/demo/#/settings) |

Tip: Open the counter on your laptop and the customer card on your phone or in a second tab in the same browser, add a stamp at the counter and watch it land on the card.

## Screenshots

**Customers open their stamp card on their phone**

![Customers open their stamp card on their phone](docs/screenshots/1-customer-card.png)

**Staff type the phone number and add a stamp for the visit**

![Staff type the phone number and add a stamp for the visit](docs/screenshots/2-counter.png)

**A full card shows the free item is ready**

![A full card shows the free item is ready](docs/screenshots/3-reward.png)

**Staff are warned before a second stamp on the same visit**

![Staff are warned before a second stamp on the same visit](docs/screenshots/4-warning.png)

**Search and filter every card, then open a customer**

![Search and filter every card, then open a customer](docs/screenshots/5-customers.png)

**The owner sees visits, busy hours and the top regulars**

![The owner sees visits, busy hours and the top regulars](docs/screenshots/6-report.png)

**Set the stamps needed, the free item and your own price**

![Set the stamps needed, the free item and your own price](docs/screenshots/7-settings.png)

**A new customer joins at the counter in a few seconds**

![A new customer joins at the counter in a few seconds](docs/screenshots/8-join.png)

## Features

- **Stamp by phone number:** Staff type the number on a large pad or search by name; the card opens as soon as the number matches.
- **Free item after N stamps:** Choose how many stamps earn a free item; the card shows when it is ready and staff give it with one tap.
- **One stamp per visit:** If a card was stamped a short time ago, staff see a warning before they add another one.
- **Join in seconds:** A new number opens a short form at the counter with the first stamp already ticked.
- **Customer card on the phone:** Customers open their card by phone number and see stamps, visits left, free items and visit history.
- **Undo mistakes:** Every stamp and free item can be undone from the message that appears, or removed later from the card.
- **Customer list:** Search, filter by free item ready, regulars, one visit away, new or not seen lately, edit details and download a CSV.
- **Regulars report:** Visits per day or week, busy hours, how often people came, top regulars and regulars who stopped coming.
- **Spend notes:** Staff can type the bill when they stamp, so the owner sees what regulars spend; it is optional.
- **Stamp sound:** The counter plays a short sound for a stamp and a chime when a card is full, once sound is turned on.
- **Your own rules:** Set the cafe name, stamps needed, the free item, its menu price, the currency and when someone counts as a regular.
- **Live sync:** Screens open in the same browser update each other within a second, with no server.

## How it works

1. Set how many stamps earn a free item and what the free item is.
2. A customer pays at the counter and says their phone number.
3. Staff type the number, the card opens, and they tap Add stamp; a new number joins in a few seconds.
4. The customer sees the new stamp on their phone and how many visits are left.
5. When the card is full, staff tap Give free item and the card starts again.
6. The owner checks the regulars report to see who comes often and who has stopped coming.

## Who it is for

It is for cafe, coffee shop, tea shop and bakery owners who want to move from paper punch cards to a stamp card kept against the phone number, and see how it would work at their counter before they spend money on it. Owners get the full picture: the counter screen staff use all day, the card a customer opens on their phone and a report of regulars and people who stopped coming. Developers get small, readable plain JavaScript they can take apart and build on.

## Run it on your own computer

It is plain HTML, CSS and JavaScript with no build step and no server code.

1. Download or clone this repository: `git clone https://github.com/asimcreative/cafe-loyalty-card.git`
2. In the folder, start any static file server, for example `python -m http.server 8000`
3. Open `http://localhost:8000/` in your browser.

To change the sample data, menu or settings, edit `demo/data.js` (settings, sample customers and the card rules). Settings can also be changed on the Settings screen. The look is in `demo/styles.css`.

## What this demo leaves out

This is a demo with no server, so data lives in one browser and the counter tablet and a customer's phone do not share stamps with each other. A real setup needs a small server and database for that. There are no staff accounts, so anyone with the link can open the staff screens, and anyone who knows a phone number can open that card. It does not send SMS or WhatsApp messages, does not connect to a till or point of sale, and does not take payments. The spend figures are only the bill amounts staff choose to type in.

## Need a custom version?

[Aymeetech](https://aymeetech.com) builds this kind of system for real businesses, with a real database, staff accounts, online payments, your own branding and support.

## FAQ

### How does a digital stamp card work?

Instead of a paper card, the stamps are saved against the customer's phone number. Staff type the number at the counter and add a stamp for the visit, and the customer can open their card on their phone at any time.

### Do customers need to install an app?

No. The customer card is a normal web page. In this demo the customer opens it by typing their phone number.

### How do I stop staff from adding extra stamps?

The counter warns when the same card was stamped within a set number of hours, and every stamp is listed with its time on the card and in the report. In a real setup each staff member would also have their own account.

### Can I change how many stamps earn a free item?

Yes. Set it in Settings, from 3 to 20. Cards keep the stamps they already have, and each free item uses up the number of stamps that was set when it was given.

### Can I see who my regular customers are?

Yes. The regulars report lists the customers with the most visits in the last 7, 30 or 90 days, and the customers list has a Regulars filter. You choose how many visits in 30 days make someone a regular.

### Can I message customers who stopped coming?

The report and the customers list show who has not visited for a set number of days, and you can download the list as a CSV. The demo does not send messages itself.

### Is Cafe Loyalty Card free?

Yes. It is open source under the MIT license. You can use it, change it and use it for clients.

### Where is the data stored?

In your own browser (localStorage). Nothing is sent to a server, so the demo works offline, but data on one device is not shared with another device.

### Can I use it for a real business?

Use it to try the idea, show a client or start your own version. A real business usually needs a database, staff accounts and backups, which this demo leaves out on purpose.

### Can I get a custom version?

Yes. [Aymeetech](https://aymeetech.com) builds custom versions with a real database, staff accounts, online payments and your branding.

## Contributing

Bug reports and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md). Run `npm test` before you open a pull request.

## License

MIT. Made by [Muhammad Asim Saleem](https://www.asimsaleem.dev). More free projects: [asimcreative.github.io](https://asimcreative.github.io/).
