---
'@mitumba/sdk': minor
---

Pay: a buyer's payments and refunds by month. `pay.listPayments({ month, cursor, limit, market })` lists the signed-in buyer's payments that moved money and their refunds, newest first, each in its own currency and market, with the buyer-visible method and receipt and no provider (`PaymentsPage`, `PaymentEntry`, `RefundEntry`, `ListPaymentsParams`); `pay.getMonthTotals({ month, market })` gives the month's totals per market and currency (paid, refunded, still owed back, net) and the months that have any (`PaymentMonthTotals`, `PaymentMonthTotal`).
