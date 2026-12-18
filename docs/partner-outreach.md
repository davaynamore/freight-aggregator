# Partner outreach drafts

None of the exchanges below offers a public way to read loads from a third-party
app, and the terms of Cargopedia and Uber Freight prohibit scraping (see
`js/data/services.js`, column "Automated access"). These drafts ask for an
official channel instead. **Nothing here has been sent.** Fill in the
`[placeholders]` before sending.

Where to send each one (all three pages were opened on 2026-12-19):

| Exchange | Channel |
|---|---|
| Cargopedia | The contact address on https://www.cargopedia.net/api (the page says TMS/ERP and other transport software providers should write there). The address did not appear in the text I could read; open the page in a browser. |
| Transporeon | The "Get in touch" form on https://www.transporeon.com/en/platform/carrier/carrier-interfaces |
| Uber Freight | The "Become an integration or API partner" form on https://www.uberfreight.com/en-US/partners/integrations |

## Draft (adapt per recipient)

**Subject:** Read-only access to open van loads (up to 3.5 t) for a free driver tool

Hello,

I am building [project name], a free web tool for drivers of vans up to 3.5 t
in Europe: [URL]. The driver enters their current position, sees open loads
ranked by revenue per kilometre including the empty run to pickup, and gets a
route to the pickup and delivery.

We do not scrape any exchange, and we know that [Cargopedia's terms prohibit
automated access / your terms restrict automated access]. We would like to do this the official way.

Could you tell us:

1. Whether there is a read-only way to search open loads for vans up to 3.5 t
   (an API, a feed, or a partner programme), and what it requires: a contract,
   a key, a fee, a minimum volume.
2. Whether we may display a short summary of each load (route, weight, date,
   price) and send the driver to your site for the contact details, with
   attribution and a link on every item.
3. Whether a free tier exists for a non-commercial driver tool.

If this is not possible, a short answer is just as useful: we will then link to
your public search page instead of showing your loads.

Thank you,
[Name], [role]
[Project name] · [URL] · [contact email]

## Per-recipient notes

- **Cargopedia.** Their API page is written for TMS/ERP providers and Enterprise
  clients; the documented examples publish and manage the client's *own* loads.
  Ask specifically about the search and list endpoints (their PDF
  `https://www.cargopedia.net/downloads/cargopedia-api.pdf` mentions search,
  request limits and fair use, but I could only read its table of contents).
  Their terms (section 6.1) mention blocking third parties that copy adverts to
  competing platforms, so point 2 above matters.
- **Transporeon.** Their interfaces page describes data exchange for carriers'
  in-house systems, activated from their side. Ask whether it covers a
  third-party tool and whether the Free plan (up to 10 tenders a week) can use it.
  Their terms page returned 404 when checked, so ask for the current terms.
- **Uber Freight.** Their integrations page invites partners to integrate *into*
  their platform, which is the opposite direction. Ask whether a read-only
  carrier-facing feed exists for Europe, and whether self-service booking for
  carriers still exists (their current Europe page describes an enterprise 4PL
  product, and the FAQ that mentions app booking is dated 2018).
- **123cargo (Alpega).** Not in the table above, but worth one email: their
  price notice says the subscription includes "connection with 123cargo through
  API service" and access to posted loads of Teleroute, Wtransnet and 123cargo
  (https://www.123cargo.eu/en/info/article/price-increase-of-123cargo-subscription.html).
  That is the only exchange I found that mentions an API inside a published
  subscription. Ask what the API returns and whether a third-party app may use it.
