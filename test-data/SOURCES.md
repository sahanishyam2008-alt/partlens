# Backtest provenance

All CSVs are generated test fixtures, not actual purchase histories or vendor CSV exports.

03-public-product-names.csv uses publicly listed product titles from iFixit and Framework.
The first three prices are retail listing snapshots observed during this test; Framework prices,
all quantities and test identifiers are synthetic. Retail pricing is not a procurement quotation.
Source URL columns preserve the product-name evidence. Access date: December 1, 2026.

- https://www.ifixit.com/Parts/PC_Laptop
- https://frame.work/products/usb-c-expansion-card?v=FRACCQ0006
- https://guides.frame.work/Guide/Heatsink+and+Fan+Replacement+Guide/84

Other fixtures cover aliases, quoted/multiline cells, all 19 categories, ambiguity,
invalid data and the 5,000-row limit. Expected results are in manifest.json.
