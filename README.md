# DataViz Studio

Charts and tables for the work people actually do. Choose finance, manufacturing or marketing, open an Excel or CSV file, and get a chart that explains itself.

![The gallery, showing the finance charts](docs/gallery.png)

## What it does

- **15 charts and tables, grouped by industry.** Each one says when to use it and when not to.
  - Finance: profit and loss waterfall, budget vs actual, cash flow, expense split, financial table
  - Manufacturing: defect Pareto, control chart, machine efficiency (OEE), production vs target, downtime table
  - Marketing: funnel, channel comparison, campaign trend, customer retention, campaign table
- **Live demos.** Every chart draws itself when you point at it.
- **Opens real spreadsheets.** It finds the header row, removes blank rows, fills merged labels, spots total rows, and lets you check the result first.
- **Suggests charts.** Describe your work in a sentence and it matches your words to charts. Paste a few numbers or open a file to see previews made with your own data.
- **Writes the main finding.** For example: "3 of 7 causes make 80% of all defects."
- **Fonts and colour themes.** Seven fonts and eight themes. Change any colour and save it as your own theme.
- **Downloads** as Excel, PowerPoint, Word, PDF, PNG, SVG or CSV. In the Office files the chart is a picture, and the title and data table can be edited. A project file keeps everything for later.

Files are read in the browser and are not uploaded anywhere.

## Run it

Open `index.html` in a browser. There is nothing to install.

## Change it

The source is in `src/`. After an edit, build the page again:

```
python3 src/build.py
```

| File | What it holds |
|---|---|
| `src/charts.js` | The 15 charts. Each is a function of the data and an animation progress from 0 to 1 |
| `src/themes.js` | Fonts and colour themes |
| `src/xlsx.js` | The Excel reader, header detection and chart matching |
| `src/app.js` | The gallery, editor, undo, saving and downloads |
| `src/match.js` | Matching a sentence to charts |
| `src/story.js` | The intro film |
| `src/office.js` | Writing Excel, PowerPoint, Word and PDF files |
| `src/lib.js` | Reading numbers and dates, colour maths, text measuring |
| `src/template.html` | Page layout and styles |

It is written in plain JavaScript and SVG, with no libraries.

## How the numbers are worked out

- **Control limits:** average ± 2.66 × the average moving range (individuals chart). Eight readings in a row on one side of the average are also marked.
- **OEE:** availability × performance × quality.
- **Pareto:** the causes that together reach 80% are marked "fix first".

## Limits

- Up to 500 rows and 30 columns.
- `.xlsx` and `.csv` files. Old `.xls` files need to be saved as `.xlsx` first.
- Google Sheets: copy the cells and paste them in.

The sample numbers are made up. The fonts are under the SIL Open Font License; see `src/fonts/`.
