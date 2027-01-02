# Budget Planner

Plan your month and see where the money goes. Add your income, give each category a budget, note your spending as it happens, and always know what is left. Made with Gulf currencies in mind (RO, KWD and BHD use 3 decimals; the Omani rial shows as RO) and works with any of nine currencies.

**Live demo:** https://itsmefaijas.github.io/budget-planner/

## Features

- Income lines, ten starter categories (rent, groceries, send home and more), add your own
- Plan vs spent vs left for every category, with a bar that turns red when you go over
- Totals: income, planned, not yet planned, spent, left to spend
- 50/30/20 guide compared with your own plan (needs, wants, savings)
- Safe amount to spend per day for the rest of the month, and where you will end at this pace (bills counted once)
- Bills every month (rent, phone, school fees) with due day, late and due-soon marks, and one tap to mark paid
- Quick add: type `12.5 groceries lulu` and it finds the category
- Carry what is left in a category to next month (↻)
- Spending donut by category and a 6-month income vs spending chart
- Import a bank statement CSV: Lulu, Talabat, Omantel and others are matched to categories, plus your own keyword rules; repeated lines are skipped
- Filter and search spending, and print the month
- A new month starts with last month's income and plan; spending added for another date goes to that date's month
- All amounts are stored as whole baisa, fils or cents, so totals never drift
- CSV export of the month, JSON backup and restore; nothing leaves your browser

## Run locally

Open `index.html`. Tests: `node --test`.

## License

MIT © Faijas · AutoTechServe
