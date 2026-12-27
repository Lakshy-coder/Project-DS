# Metric definitions

- **Total NDR:** persisted unique shipment AWBs with an NDR status in the application.
- **Contacted:** conversations persisted after an initial assistant message. This represents app-channel initiation, not proof of WhatsApp/SMS delivery.
- **Customer replies:** distinct conversations with at least one customer-role message.
- **Resolved:** conversations explicitly in resolved status.
- **Rescued:** executed and audited `reattempt`, `address_update`, or `prepaid` TMS action. This is a recovery action, not confirmed successful delivery.
- **RTO:** executed `rto` outcome count.
- **Rescue percentage:** rescued / total NDR.
- **Contact rate:** contacted / total NDR; only meaningful after external channel delivery receipts are integrated.
- **Reply rate:** replied / contacted.
- **Median resolution time:** median from conversation creation to resolved timestamp; currently unavailable in the overview endpoint.
- **AI cost per rescued:** sum of estimated usage-log INR costs / rescued actions. Requires configured provider prices and conversion rate; zero/not available does not imply an invoice value.
