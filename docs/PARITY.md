# Geometry and motion study

Measured in Chromium using [the same recording script](../scripts/recon/parity.mjs) and [local pin sweep](../scripts/recon/pins.mjs). The preview was viewed in public. No gated material, production assets or implementation were imported. The [first timing study](REFERENCE_ANALYSIS.md) gives the independent control timings.

Each column links its JSON measurements. Each wheel increment is at most 120 px with 120 ms between inputs. Images are matched by local action or page percentage, with the actual offset under each frame. Local captures use direct seeks every 2% of a pin, including its endpoints. In the measurements a dash means there was no corresponding visible element. All geometry is in CSS pixels unless marked %. Rounding, clipping, font metrics and inertial scroll can change the visible edge.

## desktop · 1440 × 900

[Public preview video](parity/reference/desktop.webm) · [BARA v1 video](parity/before/desktop.webm) · [BARA V2 video](build/video/v2/desktop.webm)

### Scene position / height / pinned travel

| Stage | [Public preview](parity/reference/desktop.json) | [BARA v1](parity/before/desktop.json) | [BARA V2](parity/v2/desktop.json) |
| --- | --- | --- | --- |
| Selection | 0 / 2430 / 1530 | 0 / 900 / 0 | 0 / 2430 / 1530 |
| Menu | 0 / 2430 / 1530 | 900 / 1073 / 0 | 0 / 2430 / 1530 |
| Method | 2430 / 9900 / 9000 | 1973 / 7200 / 6300 | 2430 / 9900 / 9000 |
| Packing | 12330 / 4680 / 3780 | 9173 / 4680 / 3780 | 12330 / 4680 / 3780 |
| Pantry | 17010 / 1581 / 0 | 13853 / 1341 / 0 | 17010 / 1581 / 0 |
| Visit | 18591 / 1890 / 990 | 15194 / 644 / 0 | 18591 / 1890 / 990 |
| Page travel | 19581 | 15582 | 19581 |

| Moment | Public preview | BARA v1 | BARA V2 |
| --- | --- | --- | --- |
| start | ![Public preview start](parity/reference/desktop-start.jpg)<br>0 px | ![BARA v1 start](parity/before/desktop-start.jpg)<br>0 px | ![BARA V2 start](parity/v2/desktop-start.jpg)<br>0 px |
| swap-move | ![Public preview swap-move](parity/reference/desktop-swap-move.jpg)<br>0 px | ![BARA v1 swap-move](parity/before/desktop-swap-move.jpg)<br>0 px | ![BARA V2 swap-move](parity/v2/desktop-swap-move.jpg)<br>0 px |
| swap | ![Public preview swap](parity/reference/desktop-swap.jpg)<br>0 px | ![BARA v1 swap](parity/before/desktop-swap.jpg)<br>0 px | ![BARA V2 swap](parity/v2/desktop-swap.jpg)<br>0 px |
| add-move | ![Public preview add-move](parity/reference/desktop-add-move.jpg)<br>0 px | ![BARA v1 add-move](parity/before/desktop-add-move.jpg)<br>0 px | ![BARA V2 add-move](parity/v2/desktop-add-move.jpg)<br>0 px |
| add | ![Public preview add](parity/reference/desktop-add.jpg)<br>0 px | ![BARA v1 add](parity/before/desktop-add.jpg)<br>0 px | ![BARA V2 add](parity/v2/desktop-add.jpg)<br>0 px |
| menu | ![Public preview menu](parity/reference/desktop-menu.jpg)<br>1530 px | ![BARA v1 menu](parity/before/desktop-menu.jpg)<br>900 px | ![BARA V2 menu](parity/v2/desktop-menu.jpg)<br>1528 px |
| row | ![Public preview row](parity/reference/desktop-row.jpg)<br>1530 px | ![BARA v1 row](parity/before/desktop-row.jpg)<br>900 px | ![BARA V2 row](parity/v2/desktop-row.jpg)<br>1238 px |
| flour | ![Public preview flour](parity/reference/desktop-flour.jpg)<br>3438 px | ![BARA v1 flour](parity/before/desktop-flour.jpg)<br>2679 px | ![BARA V2 flour](parity/v2/desktop-flour.jpg)<br>3436 px |
| basil | ![Public preview basil](parity/reference/desktop-basil.jpg)<br>7020 px | ![BARA v1 basil](parity/before/desktop-basil.jpg)<br>5185 px | ![BARA V2 basil](parity/v2/desktop-basil.jpg)<br>7019 px |
| oven | ![Public preview oven](parity/reference/desktop-oven.jpg)<br>8100 px | ![BARA v1 oven](parity/before/desktop-oven.jpg)<br>5942 px | ![BARA V2 oven](parity/v2/desktop-oven.jpg)<br>8099 px |
| cut | ![Public preview cut](parity/reference/desktop-cut.jpg)<br>10800 px | ![BARA v1 cut](parity/before/desktop-cut.jpg)<br>7832 px | ![BARA V2 cut](parity/v2/desktop-cut.jpg)<br>10800 px |
| box | ![Public preview box](parity/reference/desktop-box.jpg)<br>13388 px | ![BARA v1 box](parity/before/desktop-box.jpg)<br>10230 px | ![BARA V2 box](parity/v2/desktop-box.jpg)<br>13387 px |
| stamp | ![Public preview stamp](parity/reference/desktop-stamp.jpg)<br>14900 px | ![BARA v1 stamp](parity/before/desktop-stamp.jpg)<br>11743 px | ![BARA V2 stamp](parity/v2/desktop-stamp.jpg)<br>14900 px |
| pantry | ![Public preview pantry](parity/reference/desktop-pantry.jpg)<br>17310 px | ![BARA v1 pantry](parity/before/desktop-pantry.jpg)<br>14153 px | ![BARA V2 pantry](parity/v2/desktop-pantry.jpg)<br>17310 px |
| pin | ![Public preview pin](parity/reference/desktop-pin.jpg)<br>17116 px | ![BARA v1 pin](parity/before/desktop-pin.jpg)<br>13961 px | ![BARA V2 pin](parity/v2/desktop-pin.jpg)<br>17172 px |
| lid | ![Public preview lid](parity/reference/desktop-lid.jpg)<br>19581 px | ![BARA v1 lid](parity/before/desktop-lid.jpg)<br>15582 px | ![BARA V2 lid](parity/v2/desktop-lid.jpg)<br>19581 px |
| return | ![Public preview return](parity/reference/desktop-return.jpg)<br>0 px | ![BARA v1 return](parity/before/desktop-return.jpg)<br>0 px | ![BARA V2 return](parity/v2/desktop-return.jpg)<br>0 px |

### Placement in % of viewport · x / y / width / height

| Element | Public preview | BARA v1 | BARA V2 |
| --- | --- | --- | --- |
| header | 0 / 0 / 100 / 10.4 | 0 / 0 / 100 / 11.2 | 0 / 0 / 100 / 10.4 |
| headline | 25 / 14.3 / 50 / 12.5 | 0 / 13.9 / 100 / 16.9 | 11 / 12.9 / 78 / 14.6 |
| pizza | 21.2 / 40 / 57.6 / 92.1 | 33.8 / 29.7 / 32.5 / 52 | 23.8 / 43 / 52.5 / 84 |
| thumb | 92.4 / 72 / 5.4 / 8.7 | 83 / 51.1 / 11 / 17.6 | 92.4 / 72.3 / 5.4 / 8.7 |
| cta | 42.3 / 91.8 / 15.5 / 4.7 | 36.1 / 89 / 27.7 / 6.8 | 39.5 / 91.6 / 21 / 4.9 |
| menu | 26 / 28 / 47.9 / 7.2 | 4.4 / 14.4 / 91.2 / 10 | 27 / 22.3 / 46 / 7.2 |
| method | 2.2 / 14 / 63.6 / 7.2 | 6.8 / 16 / 31.9 / 16.3 | 2.2 / 13.4 / 63.1 / 7.2 |
| rail | 2.2 / 23.4 / 56.9 / 8.1 | 8.5 / 35.3 / 10.3 / 47.2 | 2.2 / 22.8 / 57.0 / 7.8 |
| step | 2.2 / 23.4 / 3.2 / 8.1 | 8.5 / 35.3 / 8.3 / 5.9 | 2.2 / 22.8 / 3.2 / 7.8 |
| caption | 67.2 / 15.0 / 30.6 / 2.7 | 6.8 / 85.3 / 31.0 / 9.9 | 67.2 / 10.4 / 30.6 / 6.7 |
| board | 5.1 / 32.6 / 89.9 / 63.3 | 47.6 / 19.1 / 45.6 / 73 | 4.6 / 32.1 / 90.8 / 63.9 |
| packing | 65.8 / 18 / 31.9 / 13.2 | 53.8 / 29.7 / 38.3 / 37.7 | 65.9 / 17.9 / 31.9 / 13.2 |
| map | 23.6 / -17.1 / 52.8 / 15.7 | 4.4 / -19 / 91.2 / 19.9 | 15 / -9.9 / 70 / 15.7 |
| footer | 0 / -110 / 100 / 210 | 0 / 28.5 / 100 / 71.5 | 5 / 20 / 90 / 66 |

Bounds include alpha and transforms. The v2 board reading includes the rotated paddle. In v1 the work surface was circular. Footer measures the entire visit parent in the preview and just the print in BARA. The map row measures its headline at the pantry marker.

### Type · size / line height / tracking / weight · maximum width

| Element | Public preview | BARA v1 | BARA V2 |
| --- | --- | --- | --- |
| header | 16px / 24px / normal / 400 · 1920px | 16px / 24px / normal / 500 · 1920px | 16px / 24px / normal / 500 · 100% |
| headline | 115.2 / 112.896px / -0.64px / 400 · none | 117.9px / 108.468px / -2.7117px / 760 · none | 99.6 / 99.648px / -4.48416px / 730 · none |
| cta | 12px / 18px / 1.68px / 800 · none | 16.416px / 21.3408px / normal / 750 · 100% | 12px / 15.6px / 1.08px / 750 · none |
| menu | 66.24px / 64.9152px / -2.6496px / 400 · none | 87.84px / 89.5968px / -2.28384px / 730 · none | 66.24px / 64.9152px / -2.6496px / 730 · none |
| method | 66.24px / 64.9152px / -2.6496px / 400 · none | 72px / 73.44px / -1.872px / 730 · 720px | 66.24px / 64.9152px / -2.6496px / 730 · none |
| rail | 16px / 24px / normal / 400 · none | 16px / 24px / normal / 500 · none | 16px / 24px / normal / 500 · 840px |
| step | 16px / 24px / normal / 400 · none | 18.72px / 28.08px / normal / 700 · none | 16px / 24px / normal / 500 · none |
| caption | 16 / 24px / normal / 400 · none | 19.4 / 30.132px / normal / 500 · 447.12px | 16.6 / 24.012px / normal / 500 · none |
| packing | 60.48px / 59.2704px / -2.4192px / 400 · none | 110.88px / 113.098px / -2.88288px / 730 · none | 60.48px / 59.2704px / -2.4192px / 730 · none |
| map | 72px / 70.56px / -3.24px / 400 · none | 87.84px / 89.5968px / -2.28384px / 730 · 1405.44px | 72px / 70.56px / -3.096px / 730 · 1008px |

### Column and spacing check

[Measured v2 grid and drawer](parity/v2/details.json). The menu has 86.4 px outer gutters, 278.8 px columns, 43.2px between columns, 265 px plates and a 500 px drawer. Actual group width is 1267.2 px.

| Vertical distance in px | Public preview | BARA v1 | BARA V2 |
| --- | --- | --- | --- |
| Header bottom to name | 35.0 | 24.7 | 22.0 |
| Name bottom to pizza | 117.7 | -10.3 | 139.5 |
| Order button to lower edge | 32.0 | 37.5 | 31.9 |
| Method title to first step | 20.0 | 27.0 | 19.8 |

Negative space values indicate overlap of the measured bounds. The local sweep logs include exact target and actual offsets for the [preview](parity/reference/pins/desktop.json), [v1](parity/before/pins/desktop.json) and [v2](parity/v2/pins/desktop.json).

### Step changes during wheel travel

First observed scroll position for each step. Step 1 is already active before entry. Sampling and smoothing can shift later readings by about one wheel increment. The phone preview exposes step state without showing its rail.

| Stage | Public preview | BARA v1 | BARA V2 |
| --- | --- | --- | --- |
| 1 | 120 | 65 | 78 |
| 2 | 3645 | 2877 | 3709 |
| 3 | 4428 | 3400 | 4491 |
| 4 | 5091 | 3878 | 5169 |
| 5 | 5843 | 4441 | 5845 |
| 6 | 6506 | 4858 | 6564 |
| 7 | 7289 | 5370 | 7233 |
| 8 | 8931 | 6616 | 9082 |

<details><summary>Page samples at matching percentages</summary>

| Moment | Public preview | BARA v1 | BARA V2 |
| --- | --- | --- | --- |
| 00 | ![Public preview 00](parity/reference/desktop-00.jpg)<br>0 px | ![BARA v1 00](parity/before/desktop-00.jpg)<br>0 px | ![BARA V2 00](parity/v2/desktop-00.jpg)<br>0 px |
| 02 | ![Public preview 02](parity/reference/desktop-02.jpg)<br>392 px | — | ![BARA V2 02](parity/v2/desktop-02.jpg)<br>391 px |
| 04 | ![Public preview 04](parity/reference/desktop-04.jpg)<br>783 px | — | ![BARA V2 04](parity/v2/desktop-04.jpg)<br>782 px |
| 05 | ![Public preview 05](parity/reference/desktop-05.jpg)<br>979 px | ![BARA v1 05](parity/before/desktop-05.jpg)<br>779 px | ![BARA V2 05](parity/v2/desktop-05.jpg)<br>977 px |
| 06 | ![Public preview 06](parity/reference/desktop-06.jpg)<br>1175 px | — | ![BARA V2 06](parity/v2/desktop-06.jpg)<br>1173 px |
| 10 | ![Public preview 10](parity/reference/desktop-10.jpg)<br>1958 px | ![BARA v1 10](parity/before/desktop-10.jpg)<br>1558 px | ![BARA V2 10](parity/v2/desktop-10.jpg)<br>1956 px |
| 14 | ![Public preview 14](parity/reference/desktop-14.jpg)<br>2741 px | ![BARA v1 14](parity/before/desktop-14.jpg)<br>2181 px | ![BARA V2 14](parity/v2/desktop-14.jpg)<br>2739 px |
| 15 | ![Public preview 15](parity/reference/desktop-15.jpg)<br>2937 px | ![BARA v1 15](parity/before/desktop-15.jpg)<br>2337 px | ![BARA V2 15](parity/v2/desktop-15.jpg)<br>2935 px |
| 16 | ![Public preview 16](parity/reference/desktop-16.jpg)<br>3133 px | ![BARA v1 16](parity/before/desktop-16.jpg)<br>2493 px | ![BARA V2 16](parity/v2/desktop-16.jpg)<br>3131 px |
| 18 | ![Public preview 18](parity/reference/desktop-18.jpg)<br>3525 px | ![BARA v1 18](parity/before/desktop-18.jpg)<br>2805 px | ![BARA V2 18](parity/v2/desktop-18.jpg)<br>3524 px |
| 20 | ![Public preview 20](parity/reference/desktop-20.jpg)<br>3916 px | ![BARA v1 20](parity/before/desktop-20.jpg)<br>3116 px | ![BARA V2 20](parity/v2/desktop-20.jpg)<br>3915 px |
| 22 | ![Public preview 22](parity/reference/desktop-22.jpg)<br>4308 px | ![BARA v1 22](parity/before/desktop-22.jpg)<br>3428 px | ![BARA V2 22](parity/v2/desktop-22.jpg)<br>4307 px |
| 24 | ![Public preview 24](parity/reference/desktop-24.jpg)<br>4699 px | ![BARA v1 24](parity/before/desktop-24.jpg)<br>3739 px | ![BARA V2 24](parity/v2/desktop-24.jpg)<br>4698 px |
| 25 | ![Public preview 25](parity/reference/desktop-25.jpg)<br>4895 px | ![BARA v1 25](parity/before/desktop-25.jpg)<br>3896 px | ![BARA V2 25](parity/v2/desktop-25.jpg)<br>4893 px |
| 26 | ![Public preview 26](parity/reference/desktop-26.jpg)<br>5091 px | ![BARA v1 26](parity/before/desktop-26.jpg)<br>4051 px | ![BARA V2 26](parity/v2/desktop-26.jpg)<br>5089 px |
| 28 | ![Public preview 28](parity/reference/desktop-28.jpg)<br>5483 px | ![BARA v1 28](parity/before/desktop-28.jpg)<br>4363 px | ![BARA V2 28](parity/v2/desktop-28.jpg)<br>5482 px |
| 30 | ![Public preview 30](parity/reference/desktop-30.jpg)<br>5874 px | ![BARA v1 30](parity/before/desktop-30.jpg)<br>4675 px | ![BARA V2 30](parity/v2/desktop-30.jpg)<br>5873 px |
| 32 | ![Public preview 32](parity/reference/desktop-32.jpg)<br>6266 px | ![BARA v1 32](parity/before/desktop-32.jpg)<br>4985 px | ![BARA V2 32](parity/v2/desktop-32.jpg)<br>6265 px |
| 34 | ![Public preview 34](parity/reference/desktop-34.jpg)<br>6658 px | ![BARA v1 34](parity/before/desktop-34.jpg)<br>5297 px | ![BARA V2 34](parity/v2/desktop-34.jpg)<br>6657 px |
| 35 | ![Public preview 35](parity/reference/desktop-35.jpg)<br>6853 px | ![BARA v1 35](parity/before/desktop-35.jpg)<br>5454 px | ![BARA V2 35](parity/v2/desktop-35.jpg)<br>6851 px |
| 36 | ![Public preview 36](parity/reference/desktop-36.jpg)<br>7049 px | ![BARA v1 36](parity/before/desktop-36.jpg)<br>5610 px | ![BARA V2 36](parity/v2/desktop-36.jpg)<br>7049 px |
| 38 | ![Public preview 38](parity/reference/desktop-38.jpg)<br>7441 px | ![BARA v1 38](parity/before/desktop-38.jpg)<br>5921 px | ![BARA V2 38](parity/v2/desktop-38.jpg)<br>7440 px |
| 40 | ![Public preview 40](parity/reference/desktop-40.jpg)<br>7832 px | ![BARA v1 40](parity/before/desktop-40.jpg)<br>6233 px | ![BARA V2 40](parity/v2/desktop-40.jpg)<br>7831 px |
| 42 | ![Public preview 42](parity/reference/desktop-42.jpg)<br>8224 px | ![BARA v1 42](parity/before/desktop-42.jpg)<br>6543 px | ![BARA V2 42](parity/v2/desktop-42.jpg)<br>8223 px |
| 44 | ![Public preview 44](parity/reference/desktop-44.jpg)<br>8616 px | ![BARA v1 44](parity/before/desktop-44.jpg)<br>6856 px | ![BARA V2 44](parity/v2/desktop-44.jpg)<br>8615 px |
| 45 | ![Public preview 45](parity/reference/desktop-45.jpg)<br>8811 px | ![BARA v1 45](parity/before/desktop-45.jpg)<br>7011 px | ![BARA V2 45](parity/v2/desktop-45.jpg)<br>8810 px |
| 46 | ![Public preview 46](parity/reference/desktop-46.jpg)<br>9007 px | ![BARA v1 46](parity/before/desktop-46.jpg)<br>7168 px | ![BARA V2 46](parity/v2/desktop-46.jpg)<br>9006 px |
| 48 | ![Public preview 48](parity/reference/desktop-48.jpg)<br>9399 px | ![BARA v1 48](parity/before/desktop-48.jpg)<br>7479 px | ![BARA V2 48](parity/v2/desktop-48.jpg)<br>9398 px |
| 50 | ![Public preview 50](parity/reference/desktop-50.jpg)<br>9791 px | ![BARA v1 50](parity/before/desktop-50.jpg)<br>7790 px | ![BARA V2 50](parity/v2/desktop-50.jpg)<br>9790 px |
| 52 | ![Public preview 52](parity/reference/desktop-52.jpg)<br>10182 px | ![BARA v1 52](parity/before/desktop-52.jpg)<br>8103 px | ![BARA V2 52](parity/v2/desktop-52.jpg)<br>10181 px |
| 54 | ![Public preview 54](parity/reference/desktop-54.jpg)<br>10574 px | — | ![BARA V2 54](parity/v2/desktop-54.jpg)<br>10573 px |
| 55 | ![Public preview 55](parity/reference/desktop-55.jpg)<br>10770 px | ![BARA v1 55](parity/before/desktop-55.jpg)<br>8570 px | ![BARA V2 55](parity/v2/desktop-55.jpg)<br>10769 px |
| 56 | ![Public preview 56](parity/reference/desktop-56.jpg)<br>10965 px | — | ![BARA V2 56](parity/v2/desktop-56.jpg)<br>10964 px |
| 58 | ![Public preview 58](parity/reference/desktop-58.jpg)<br>11357 px | — | ![BARA V2 58](parity/v2/desktop-58.jpg)<br>11356 px |
| 60 | ![Public preview 60](parity/reference/desktop-60.jpg)<br>11749 px | ![BARA v1 60](parity/before/desktop-60.jpg)<br>9348 px | ![BARA V2 60](parity/v2/desktop-60.jpg)<br>11748 px |
| 62 | — | ![BARA v1 62](parity/before/desktop-62.jpg)<br>9660 px | — |
| 64 | ![Public preview 64](parity/reference/desktop-64.jpg)<br>12532 px | ![BARA v1 64](parity/before/desktop-64.jpg)<br>9971 px | ![BARA V2 64](parity/v2/desktop-64.jpg)<br>12531 px |
| 65 | ![Public preview 65](parity/reference/desktop-65.jpg)<br>12728 px | ![BARA v1 65](parity/before/desktop-65.jpg)<br>10127 px | ![BARA V2 65](parity/v2/desktop-65.jpg)<br>12727 px |
| 66 | ![Public preview 66](parity/reference/desktop-66.jpg)<br>12923 px | ![BARA v1 66](parity/before/desktop-66.jpg)<br>10283 px | ![BARA V2 66](parity/v2/desktop-66.jpg)<br>12922 px |
| 68 | ![Public preview 68](parity/reference/desktop-68.jpg)<br>13315 px | ![BARA v1 68](parity/before/desktop-68.jpg)<br>10595 px | ![BARA V2 68](parity/v2/desktop-68.jpg)<br>13314 px |
| 70 | ![Public preview 70](parity/reference/desktop-70.jpg)<br>13707 px | ![BARA v1 70](parity/before/desktop-70.jpg)<br>10906 px | ![BARA V2 70](parity/v2/desktop-70.jpg)<br>13705 px |
| 72 | ![Public preview 72](parity/reference/desktop-72.jpg)<br>14098 px | ![BARA v1 72](parity/before/desktop-72.jpg)<br>11218 px | ![BARA V2 72](parity/v2/desktop-72.jpg)<br>14097 px |
| 74 | ![Public preview 74](parity/reference/desktop-74.jpg)<br>14490 px | ![BARA v1 74](parity/before/desktop-74.jpg)<br>11530 px | ![BARA V2 74](parity/v2/desktop-74.jpg)<br>14489 px |
| 75 | ![Public preview 75](parity/reference/desktop-75.jpg)<br>14686 px | ![BARA v1 75](parity/before/desktop-75.jpg)<br>11687 px | ![BARA V2 75](parity/v2/desktop-75.jpg)<br>14685 px |
| 76 | ![Public preview 76](parity/reference/desktop-76.jpg)<br>14882 px | ![BARA v1 76](parity/before/desktop-76.jpg)<br>11841 px | ![BARA V2 76](parity/v2/desktop-76.jpg)<br>14881 px |
| 78 | ![Public preview 78](parity/reference/desktop-78.jpg)<br>15273 px | ![BARA v1 78](parity/before/desktop-78.jpg)<br>12153 px | ![BARA V2 78](parity/v2/desktop-78.jpg)<br>15272 px |
| 80 | ![Public preview 80](parity/reference/desktop-80.jpg)<br>15665 px | ![BARA v1 80](parity/before/desktop-80.jpg)<br>12465 px | ![BARA V2 80](parity/v2/desktop-80.jpg)<br>15664 px |
| 82 | ![Public preview 82](parity/reference/desktop-82.jpg)<br>16056 px | ![BARA v1 82](parity/before/desktop-82.jpg)<br>12776 px | ![BARA V2 82](parity/v2/desktop-82.jpg)<br>16055 px |
| 85 | ![Public preview 85](parity/reference/desktop-85.jpg)<br>16644 px | ![BARA v1 85](parity/before/desktop-85.jpg)<br>13243 px | ![BARA V2 85](parity/v2/desktop-85.jpg)<br>16642 px |
| 90 | ![Public preview 90](parity/reference/desktop-90.jpg)<br>17623 px | ![BARA v1 90](parity/before/desktop-90.jpg)<br>14023 px | ![BARA V2 90](parity/v2/desktop-90.jpg)<br>17621 px |
| 95 | ![Public preview 95](parity/reference/desktop-95.jpg)<br>18602 px | ![BARA v1 95](parity/before/desktop-95.jpg)<br>14802 px | ![BARA V2 95](parity/v2/desktop-95.jpg)<br>18601 px |
| 96 | ![Public preview 96](parity/reference/desktop-96.jpg)<br>18798 px | — | ![BARA V2 96](parity/v2/desktop-96.jpg)<br>18797 px |
| 98 | ![Public preview 98](parity/reference/desktop-98.jpg)<br>19189 px | — | ![BARA V2 98](parity/v2/desktop-98.jpg)<br>19188 px |
| 100 | ![Public preview 100](parity/reference/desktop-lid.jpg)<br>19581 px | ![BARA v1 100](parity/before/desktop-lid.jpg)<br>15582 px | ![BARA V2 100](parity/v2/desktop-lid.jpg)<br>19581 px |

</details>

<details><summary>Selection · local 2% samples</summary>

| Travel | Public preview | BARA v1 | BARA V2 |
| --- | --- | --- | --- |
| 0% | [0 px](parity/reference/pins/desktop-top-0.jpg) | — | [0 px](parity/v2/pins/desktop-hero-0.jpg) |
| 2% | [31 px](parity/reference/pins/desktop-top-2.jpg) | — | [31 px](parity/v2/pins/desktop-hero-2.jpg) |
| 4% | [61 px](parity/reference/pins/desktop-top-4.jpg) | — | [61 px](parity/v2/pins/desktop-hero-4.jpg) |
| 6% | [92 px](parity/reference/pins/desktop-top-6.jpg) | — | [92 px](parity/v2/pins/desktop-hero-6.jpg) |
| 8% | [122 px](parity/reference/pins/desktop-top-8.jpg) | — | [122 px](parity/v2/pins/desktop-hero-8.jpg) |
| 10% | [153 px](parity/reference/pins/desktop-top-10.jpg) | — | [153 px](parity/v2/pins/desktop-hero-10.jpg) |
| 12% | [184 px](parity/reference/pins/desktop-top-12.jpg) | — | [184 px](parity/v2/pins/desktop-hero-12.jpg) |
| 14% | [214 px](parity/reference/pins/desktop-top-14.jpg) | — | [214 px](parity/v2/pins/desktop-hero-14.jpg) |
| 16% | [245 px](parity/reference/pins/desktop-top-16.jpg) | — | [245 px](parity/v2/pins/desktop-hero-16.jpg) |
| 18% | [275 px](parity/reference/pins/desktop-top-18.jpg) | — | [275 px](parity/v2/pins/desktop-hero-18.jpg) |
| 20% | [306 px](parity/reference/pins/desktop-top-20.jpg) | — | [306 px](parity/v2/pins/desktop-hero-20.jpg) |
| 22% | [337 px](parity/reference/pins/desktop-top-22.jpg) | — | [337 px](parity/v2/pins/desktop-hero-22.jpg) |
| 24% | [367 px](parity/reference/pins/desktop-top-24.jpg) | — | [367 px](parity/v2/pins/desktop-hero-24.jpg) |
| 26% | [398 px](parity/reference/pins/desktop-top-26.jpg) | — | [398 px](parity/v2/pins/desktop-hero-26.jpg) |
| 28% | [428 px](parity/reference/pins/desktop-top-28.jpg) | — | [428 px](parity/v2/pins/desktop-hero-28.jpg) |
| 30% | [459 px](parity/reference/pins/desktop-top-30.jpg) | — | [459 px](parity/v2/pins/desktop-hero-30.jpg) |
| 32% | [490 px](parity/reference/pins/desktop-top-32.jpg) | — | [490 px](parity/v2/pins/desktop-hero-32.jpg) |
| 34% | [520 px](parity/reference/pins/desktop-top-34.jpg) | — | [520 px](parity/v2/pins/desktop-hero-34.jpg) |
| 36% | [551 px](parity/reference/pins/desktop-top-36.jpg) | — | [551 px](parity/v2/pins/desktop-hero-36.jpg) |
| 38% | [581 px](parity/reference/pins/desktop-top-38.jpg) | — | [581 px](parity/v2/pins/desktop-hero-38.jpg) |
| 40% | [612 px](parity/reference/pins/desktop-top-40.jpg) | — | [612 px](parity/v2/pins/desktop-hero-40.jpg) |
| 42% | [643 px](parity/reference/pins/desktop-top-42.jpg) | — | [643 px](parity/v2/pins/desktop-hero-42.jpg) |
| 44% | [673 px](parity/reference/pins/desktop-top-44.jpg) | — | [673 px](parity/v2/pins/desktop-hero-44.jpg) |
| 46% | [704 px](parity/reference/pins/desktop-top-46.jpg) | — | [704 px](parity/v2/pins/desktop-hero-46.jpg) |
| 48% | [734 px](parity/reference/pins/desktop-top-48.jpg) | — | [734 px](parity/v2/pins/desktop-hero-48.jpg) |
| 50% | [765 px](parity/reference/pins/desktop-top-50.jpg) | — | [765 px](parity/v2/pins/desktop-hero-50.jpg) |
| 52% | [796 px](parity/reference/pins/desktop-top-52.jpg) | — | [796 px](parity/v2/pins/desktop-hero-52.jpg) |
| 54% | [826 px](parity/reference/pins/desktop-top-54.jpg) | — | [826 px](parity/v2/pins/desktop-hero-54.jpg) |
| 56% | [857 px](parity/reference/pins/desktop-top-56.jpg) | — | [857 px](parity/v2/pins/desktop-hero-56.jpg) |
| 58% | [887 px](parity/reference/pins/desktop-top-58.jpg) | — | [887 px](parity/v2/pins/desktop-hero-58.jpg) |
| 60% | [918 px](parity/reference/pins/desktop-top-60.jpg) | — | [918 px](parity/v2/pins/desktop-hero-60.jpg) |
| 62% | [949 px](parity/reference/pins/desktop-top-62.jpg) | — | [949 px](parity/v2/pins/desktop-hero-62.jpg) |
| 64% | [979 px](parity/reference/pins/desktop-top-64.jpg) | — | [979 px](parity/v2/pins/desktop-hero-64.jpg) |
| 66% | [1010 px](parity/reference/pins/desktop-top-66.jpg) | — | [1010 px](parity/v2/pins/desktop-hero-66.jpg) |
| 68% | [1040 px](parity/reference/pins/desktop-top-68.jpg) | — | [1040 px](parity/v2/pins/desktop-hero-68.jpg) |
| 70% | [1071 px](parity/reference/pins/desktop-top-70.jpg) | — | [1071 px](parity/v2/pins/desktop-hero-70.jpg) |
| 72% | [1102 px](parity/reference/pins/desktop-top-72.jpg) | — | [1102 px](parity/v2/pins/desktop-hero-72.jpg) |
| 74% | [1132 px](parity/reference/pins/desktop-top-74.jpg) | — | [1132 px](parity/v2/pins/desktop-hero-74.jpg) |
| 76% | [1163 px](parity/reference/pins/desktop-top-76.jpg) | — | [1163 px](parity/v2/pins/desktop-hero-76.jpg) |
| 78% | [1193 px](parity/reference/pins/desktop-top-78.jpg) | — | [1193 px](parity/v2/pins/desktop-hero-78.jpg) |
| 80% | [1224 px](parity/reference/pins/desktop-top-80.jpg) | — | [1224 px](parity/v2/pins/desktop-hero-80.jpg) |
| 82% | [1255 px](parity/reference/pins/desktop-top-82.jpg) | — | [1255 px](parity/v2/pins/desktop-hero-82.jpg) |
| 84% | [1285 px](parity/reference/pins/desktop-top-84.jpg) | — | [1285 px](parity/v2/pins/desktop-hero-84.jpg) |
| 86% | [1316 px](parity/reference/pins/desktop-top-86.jpg) | — | [1316 px](parity/v2/pins/desktop-hero-86.jpg) |
| 88% | [1346 px](parity/reference/pins/desktop-top-88.jpg) | — | [1346 px](parity/v2/pins/desktop-hero-88.jpg) |
| 90% | [1377 px](parity/reference/pins/desktop-top-90.jpg) | — | [1377 px](parity/v2/pins/desktop-hero-90.jpg) |
| 92% | [1408 px](parity/reference/pins/desktop-top-92.jpg) | — | [1408 px](parity/v2/pins/desktop-hero-92.jpg) |
| 94% | [1438 px](parity/reference/pins/desktop-top-94.jpg) | — | [1438 px](parity/v2/pins/desktop-hero-94.jpg) |
| 96% | [1469 px](parity/reference/pins/desktop-top-96.jpg) | — | [1469 px](parity/v2/pins/desktop-hero-96.jpg) |
| 98% | [1499 px](parity/reference/pins/desktop-top-98.jpg) | — | [1499 px](parity/v2/pins/desktop-hero-98.jpg) |
| 100% | [1530 px](parity/reference/pins/desktop-top-100.jpg) | — | [1530 px](parity/v2/pins/desktop-hero-100.jpg) |

</details>

<details><summary>Method · local 2% samples</summary>

| Travel | Public preview | BARA v1 | BARA V2 |
| --- | --- | --- | --- |
| 0% | [2430 px](parity/reference/pins/desktop-method-0.jpg) | [1973 px](parity/before/pins/desktop-cara-0.jpg) | [2430 px](parity/v2/pins/desktop-cara-0.jpg) |
| 2% | [2610 px](parity/reference/pins/desktop-method-2.jpg) | [2099 px](parity/before/pins/desktop-cara-2.jpg) | [2610 px](parity/v2/pins/desktop-cara-2.jpg) |
| 4% | [2790 px](parity/reference/pins/desktop-method-4.jpg) | [2225 px](parity/before/pins/desktop-cara-4.jpg) | [2790 px](parity/v2/pins/desktop-cara-4.jpg) |
| 6% | [2970 px](parity/reference/pins/desktop-method-6.jpg) | [2351 px](parity/before/pins/desktop-cara-6.jpg) | [2970 px](parity/v2/pins/desktop-cara-6.jpg) |
| 8% | [3150 px](parity/reference/pins/desktop-method-8.jpg) | [2477 px](parity/before/pins/desktop-cara-8.jpg) | [3150 px](parity/v2/pins/desktop-cara-8.jpg) |
| 10% | [3330 px](parity/reference/pins/desktop-method-10.jpg) | [2603 px](parity/before/pins/desktop-cara-10.jpg) | [3330 px](parity/v2/pins/desktop-cara-10.jpg) |
| 12% | [3510 px](parity/reference/pins/desktop-method-12.jpg) | [2729 px](parity/before/pins/desktop-cara-12.jpg) | [3510 px](parity/v2/pins/desktop-cara-12.jpg) |
| 14% | [3690 px](parity/reference/pins/desktop-method-14.jpg) | [2855 px](parity/before/pins/desktop-cara-14.jpg) | [3690 px](parity/v2/pins/desktop-cara-14.jpg) |
| 16% | [3870 px](parity/reference/pins/desktop-method-16.jpg) | [2981 px](parity/before/pins/desktop-cara-16.jpg) | [3870 px](parity/v2/pins/desktop-cara-16.jpg) |
| 18% | [4050 px](parity/reference/pins/desktop-method-18.jpg) | [3107 px](parity/before/pins/desktop-cara-18.jpg) | [4050 px](parity/v2/pins/desktop-cara-18.jpg) |
| 20% | [4230 px](parity/reference/pins/desktop-method-20.jpg) | [3233 px](parity/before/pins/desktop-cara-20.jpg) | [4230 px](parity/v2/pins/desktop-cara-20.jpg) |
| 22% | [4410 px](parity/reference/pins/desktop-method-22.jpg) | [3359 px](parity/before/pins/desktop-cara-22.jpg) | [4410 px](parity/v2/pins/desktop-cara-22.jpg) |
| 24% | [4590 px](parity/reference/pins/desktop-method-24.jpg) | [3485 px](parity/before/pins/desktop-cara-24.jpg) | [4590 px](parity/v2/pins/desktop-cara-24.jpg) |
| 26% | [4770 px](parity/reference/pins/desktop-method-26.jpg) | [3611 px](parity/before/pins/desktop-cara-26.jpg) | [4770 px](parity/v2/pins/desktop-cara-26.jpg) |
| 28% | [4950 px](parity/reference/pins/desktop-method-28.jpg) | [3737 px](parity/before/pins/desktop-cara-28.jpg) | [4950 px](parity/v2/pins/desktop-cara-28.jpg) |
| 30% | [5130 px](parity/reference/pins/desktop-method-30.jpg) | [3863 px](parity/before/pins/desktop-cara-30.jpg) | [5130 px](parity/v2/pins/desktop-cara-30.jpg) |
| 32% | [5310 px](parity/reference/pins/desktop-method-32.jpg) | [3989 px](parity/before/pins/desktop-cara-32.jpg) | [5310 px](parity/v2/pins/desktop-cara-32.jpg) |
| 34% | [5490 px](parity/reference/pins/desktop-method-34.jpg) | [4115 px](parity/before/pins/desktop-cara-34.jpg) | [5490 px](parity/v2/pins/desktop-cara-34.jpg) |
| 36% | [5670 px](parity/reference/pins/desktop-method-36.jpg) | [4241 px](parity/before/pins/desktop-cara-36.jpg) | [5670 px](parity/v2/pins/desktop-cara-36.jpg) |
| 38% | [5850 px](parity/reference/pins/desktop-method-38.jpg) | [4367 px](parity/before/pins/desktop-cara-38.jpg) | [5850 px](parity/v2/pins/desktop-cara-38.jpg) |
| 40% | [6030 px](parity/reference/pins/desktop-method-40.jpg) | [4493 px](parity/before/pins/desktop-cara-40.jpg) | [6030 px](parity/v2/pins/desktop-cara-40.jpg) |
| 42% | [6210 px](parity/reference/pins/desktop-method-42.jpg) | [4619 px](parity/before/pins/desktop-cara-42.jpg) | [6210 px](parity/v2/pins/desktop-cara-42.jpg) |
| 44% | [6390 px](parity/reference/pins/desktop-method-44.jpg) | [4745 px](parity/before/pins/desktop-cara-44.jpg) | [6390 px](parity/v2/pins/desktop-cara-44.jpg) |
| 46% | [6570 px](parity/reference/pins/desktop-method-46.jpg) | [4871 px](parity/before/pins/desktop-cara-46.jpg) | [6570 px](parity/v2/pins/desktop-cara-46.jpg) |
| 48% | [6750 px](parity/reference/pins/desktop-method-48.jpg) | [4997 px](parity/before/pins/desktop-cara-48.jpg) | [6750 px](parity/v2/pins/desktop-cara-48.jpg) |
| 50% | [6930 px](parity/reference/pins/desktop-method-50.jpg) | [5123 px](parity/before/pins/desktop-cara-50.jpg) | [6930 px](parity/v2/pins/desktop-cara-50.jpg) |
| 52% | [7110 px](parity/reference/pins/desktop-method-52.jpg) | [5249 px](parity/before/pins/desktop-cara-52.jpg) | [7110 px](parity/v2/pins/desktop-cara-52.jpg) |
| 54% | [7290 px](parity/reference/pins/desktop-method-54.jpg) | [5375 px](parity/before/pins/desktop-cara-54.jpg) | [7290 px](parity/v2/pins/desktop-cara-54.jpg) |
| 56% | [7470 px](parity/reference/pins/desktop-method-56.jpg) | [5501 px](parity/before/pins/desktop-cara-56.jpg) | [7470 px](parity/v2/pins/desktop-cara-56.jpg) |
| 58% | [7650 px](parity/reference/pins/desktop-method-58.jpg) | [5627 px](parity/before/pins/desktop-cara-58.jpg) | [7650 px](parity/v2/pins/desktop-cara-58.jpg) |
| 60% | [7830 px](parity/reference/pins/desktop-method-60.jpg) | [5753 px](parity/before/pins/desktop-cara-60.jpg) | [7830 px](parity/v2/pins/desktop-cara-60.jpg) |
| 62% | [8010 px](parity/reference/pins/desktop-method-62.jpg) | [5879 px](parity/before/pins/desktop-cara-62.jpg) | [8010 px](parity/v2/pins/desktop-cara-62.jpg) |
| 64% | [8190 px](parity/reference/pins/desktop-method-64.jpg) | [6005 px](parity/before/pins/desktop-cara-64.jpg) | [8190 px](parity/v2/pins/desktop-cara-64.jpg) |
| 66% | [8370 px](parity/reference/pins/desktop-method-66.jpg) | [6131 px](parity/before/pins/desktop-cara-66.jpg) | [8370 px](parity/v2/pins/desktop-cara-66.jpg) |
| 68% | [8550 px](parity/reference/pins/desktop-method-68.jpg) | [6257 px](parity/before/pins/desktop-cara-68.jpg) | [8550 px](parity/v2/pins/desktop-cara-68.jpg) |
| 70% | [8730 px](parity/reference/pins/desktop-method-70.jpg) | [6383 px](parity/before/pins/desktop-cara-70.jpg) | [8730 px](parity/v2/pins/desktop-cara-70.jpg) |
| 72% | [8910 px](parity/reference/pins/desktop-method-72.jpg) | [6509 px](parity/before/pins/desktop-cara-72.jpg) | [8910 px](parity/v2/pins/desktop-cara-72.jpg) |
| 74% | [9090 px](parity/reference/pins/desktop-method-74.jpg) | [6635 px](parity/before/pins/desktop-cara-74.jpg) | [9090 px](parity/v2/pins/desktop-cara-74.jpg) |
| 76% | [9270 px](parity/reference/pins/desktop-method-76.jpg) | [6761 px](parity/before/pins/desktop-cara-76.jpg) | [9270 px](parity/v2/pins/desktop-cara-76.jpg) |
| 78% | [9450 px](parity/reference/pins/desktop-method-78.jpg) | [6887 px](parity/before/pins/desktop-cara-78.jpg) | [9450 px](parity/v2/pins/desktop-cara-78.jpg) |
| 80% | [9630 px](parity/reference/pins/desktop-method-80.jpg) | [7013 px](parity/before/pins/desktop-cara-80.jpg) | [9630 px](parity/v2/pins/desktop-cara-80.jpg) |
| 82% | [9810 px](parity/reference/pins/desktop-method-82.jpg) | [7139 px](parity/before/pins/desktop-cara-82.jpg) | [9810 px](parity/v2/pins/desktop-cara-82.jpg) |
| 84% | [9990 px](parity/reference/pins/desktop-method-84.jpg) | [7265 px](parity/before/pins/desktop-cara-84.jpg) | [9990 px](parity/v2/pins/desktop-cara-84.jpg) |
| 86% | [10170 px](parity/reference/pins/desktop-method-86.jpg) | [7391 px](parity/before/pins/desktop-cara-86.jpg) | [10170 px](parity/v2/pins/desktop-cara-86.jpg) |
| 88% | [10350 px](parity/reference/pins/desktop-method-88.jpg) | [7517 px](parity/before/pins/desktop-cara-88.jpg) | [10350 px](parity/v2/pins/desktop-cara-88.jpg) |
| 90% | [10530 px](parity/reference/pins/desktop-method-90.jpg) | [7643 px](parity/before/pins/desktop-cara-90.jpg) | [10530 px](parity/v2/pins/desktop-cara-90.jpg) |
| 92% | [10710 px](parity/reference/pins/desktop-method-92.jpg) | [7769 px](parity/before/pins/desktop-cara-92.jpg) | [10710 px](parity/v2/pins/desktop-cara-92.jpg) |
| 94% | [10890 px](parity/reference/pins/desktop-method-94.jpg) | [7895 px](parity/before/pins/desktop-cara-94.jpg) | [10890 px](parity/v2/pins/desktop-cara-94.jpg) |
| 96% | [11070 px](parity/reference/pins/desktop-method-96.jpg) | [8021 px](parity/before/pins/desktop-cara-96.jpg) | [11070 px](parity/v2/pins/desktop-cara-96.jpg) |
| 98% | [11250 px](parity/reference/pins/desktop-method-98.jpg) | [8147 px](parity/before/pins/desktop-cara-98.jpg) | [11250 px](parity/v2/pins/desktop-cara-98.jpg) |
| 100% | [11430 px](parity/reference/pins/desktop-method-100.jpg) | [8273 px](parity/before/pins/desktop-cara-100.jpg) | [11430 px](parity/v2/pins/desktop-cara-100.jpg) |

</details>

<details><summary>Packing · local 2% samples</summary>

| Travel | Public preview | BARA v1 | BARA V2 |
| --- | --- | --- | --- |
| 0% | [12330 px](parity/reference/pins/desktop-order-0.jpg) | [9173 px](parity/before/pins/desktop-kotak-0.jpg) | [12330 px](parity/v2/pins/desktop-kotak-0.jpg) |
| 2% | [12406 px](parity/reference/pins/desktop-order-2.jpg) | [9249 px](parity/before/pins/desktop-kotak-2.jpg) | [12406 px](parity/v2/pins/desktop-kotak-2.jpg) |
| 4% | [12481 px](parity/reference/pins/desktop-order-4.jpg) | [9324 px](parity/before/pins/desktop-kotak-4.jpg) | [12481 px](parity/v2/pins/desktop-kotak-4.jpg) |
| 6% | [12557 px](parity/reference/pins/desktop-order-6.jpg) | [9400 px](parity/before/pins/desktop-kotak-6.jpg) | [12557 px](parity/v2/pins/desktop-kotak-6.jpg) |
| 8% | [12632 px](parity/reference/pins/desktop-order-8.jpg) | [9475 px](parity/before/pins/desktop-kotak-8.jpg) | [12632 px](parity/v2/pins/desktop-kotak-8.jpg) |
| 10% | [12708 px](parity/reference/pins/desktop-order-10.jpg) | [9551 px](parity/before/pins/desktop-kotak-10.jpg) | [12708 px](parity/v2/pins/desktop-kotak-10.jpg) |
| 12% | [12784 px](parity/reference/pins/desktop-order-12.jpg) | [9627 px](parity/before/pins/desktop-kotak-12.jpg) | [12784 px](parity/v2/pins/desktop-kotak-12.jpg) |
| 14% | [12859 px](parity/reference/pins/desktop-order-14.jpg) | [9702 px](parity/before/pins/desktop-kotak-14.jpg) | [12859 px](parity/v2/pins/desktop-kotak-14.jpg) |
| 16% | [12935 px](parity/reference/pins/desktop-order-16.jpg) | [9778 px](parity/before/pins/desktop-kotak-16.jpg) | [12935 px](parity/v2/pins/desktop-kotak-16.jpg) |
| 18% | [13010 px](parity/reference/pins/desktop-order-18.jpg) | [9853 px](parity/before/pins/desktop-kotak-18.jpg) | [13010 px](parity/v2/pins/desktop-kotak-18.jpg) |
| 20% | [13086 px](parity/reference/pins/desktop-order-20.jpg) | [9929 px](parity/before/pins/desktop-kotak-20.jpg) | [13086 px](parity/v2/pins/desktop-kotak-20.jpg) |
| 22% | [13162 px](parity/reference/pins/desktop-order-22.jpg) | [10005 px](parity/before/pins/desktop-kotak-22.jpg) | [13162 px](parity/v2/pins/desktop-kotak-22.jpg) |
| 24% | [13237 px](parity/reference/pins/desktop-order-24.jpg) | [10080 px](parity/before/pins/desktop-kotak-24.jpg) | [13237 px](parity/v2/pins/desktop-kotak-24.jpg) |
| 26% | [13313 px](parity/reference/pins/desktop-order-26.jpg) | [10156 px](parity/before/pins/desktop-kotak-26.jpg) | [13313 px](parity/v2/pins/desktop-kotak-26.jpg) |
| 28% | [13388 px](parity/reference/pins/desktop-order-28.jpg) | [10231 px](parity/before/pins/desktop-kotak-28.jpg) | [13388 px](parity/v2/pins/desktop-kotak-28.jpg) |
| 30% | [13464 px](parity/reference/pins/desktop-order-30.jpg) | [10307 px](parity/before/pins/desktop-kotak-30.jpg) | [13464 px](parity/v2/pins/desktop-kotak-30.jpg) |
| 32% | [13540 px](parity/reference/pins/desktop-order-32.jpg) | [10383 px](parity/before/pins/desktop-kotak-32.jpg) | [13540 px](parity/v2/pins/desktop-kotak-32.jpg) |
| 34% | [13615 px](parity/reference/pins/desktop-order-34.jpg) | [10458 px](parity/before/pins/desktop-kotak-34.jpg) | [13615 px](parity/v2/pins/desktop-kotak-34.jpg) |
| 36% | [13691 px](parity/reference/pins/desktop-order-36.jpg) | [10534 px](parity/before/pins/desktop-kotak-36.jpg) | [13691 px](parity/v2/pins/desktop-kotak-36.jpg) |
| 38% | [13766 px](parity/reference/pins/desktop-order-38.jpg) | [10609 px](parity/before/pins/desktop-kotak-38.jpg) | [13766 px](parity/v2/pins/desktop-kotak-38.jpg) |
| 40% | [13842 px](parity/reference/pins/desktop-order-40.jpg) | [10685 px](parity/before/pins/desktop-kotak-40.jpg) | [13842 px](parity/v2/pins/desktop-kotak-40.jpg) |
| 42% | [13918 px](parity/reference/pins/desktop-order-42.jpg) | [10761 px](parity/before/pins/desktop-kotak-42.jpg) | [13918 px](parity/v2/pins/desktop-kotak-42.jpg) |
| 44% | [13993 px](parity/reference/pins/desktop-order-44.jpg) | [10836 px](parity/before/pins/desktop-kotak-44.jpg) | [13993 px](parity/v2/pins/desktop-kotak-44.jpg) |
| 46% | [14069 px](parity/reference/pins/desktop-order-46.jpg) | [10912 px](parity/before/pins/desktop-kotak-46.jpg) | [14069 px](parity/v2/pins/desktop-kotak-46.jpg) |
| 48% | [14144 px](parity/reference/pins/desktop-order-48.jpg) | [10987 px](parity/before/pins/desktop-kotak-48.jpg) | [14144 px](parity/v2/pins/desktop-kotak-48.jpg) |
| 50% | [14220 px](parity/reference/pins/desktop-order-50.jpg) | [11063 px](parity/before/pins/desktop-kotak-50.jpg) | [14220 px](parity/v2/pins/desktop-kotak-50.jpg) |
| 52% | [14296 px](parity/reference/pins/desktop-order-52.jpg) | [11139 px](parity/before/pins/desktop-kotak-52.jpg) | [14296 px](parity/v2/pins/desktop-kotak-52.jpg) |
| 54% | [14371 px](parity/reference/pins/desktop-order-54.jpg) | [11214 px](parity/before/pins/desktop-kotak-54.jpg) | [14371 px](parity/v2/pins/desktop-kotak-54.jpg) |
| 56% | [14447 px](parity/reference/pins/desktop-order-56.jpg) | [11290 px](parity/before/pins/desktop-kotak-56.jpg) | [14447 px](parity/v2/pins/desktop-kotak-56.jpg) |
| 58% | [14522 px](parity/reference/pins/desktop-order-58.jpg) | [11365 px](parity/before/pins/desktop-kotak-58.jpg) | [14522 px](parity/v2/pins/desktop-kotak-58.jpg) |
| 60% | [14598 px](parity/reference/pins/desktop-order-60.jpg) | [11441 px](parity/before/pins/desktop-kotak-60.jpg) | [14598 px](parity/v2/pins/desktop-kotak-60.jpg) |
| 62% | [14674 px](parity/reference/pins/desktop-order-62.jpg) | [11517 px](parity/before/pins/desktop-kotak-62.jpg) | [14674 px](parity/v2/pins/desktop-kotak-62.jpg) |
| 64% | [14749 px](parity/reference/pins/desktop-order-64.jpg) | [11592 px](parity/before/pins/desktop-kotak-64.jpg) | [14749 px](parity/v2/pins/desktop-kotak-64.jpg) |
| 66% | [14825 px](parity/reference/pins/desktop-order-66.jpg) | [11668 px](parity/before/pins/desktop-kotak-66.jpg) | [14825 px](parity/v2/pins/desktop-kotak-66.jpg) |
| 68% | [14900 px](parity/reference/pins/desktop-order-68.jpg) | [11743 px](parity/before/pins/desktop-kotak-68.jpg) | [14900 px](parity/v2/pins/desktop-kotak-68.jpg) |
| 70% | [14976 px](parity/reference/pins/desktop-order-70.jpg) | [11819 px](parity/before/pins/desktop-kotak-70.jpg) | [14976 px](parity/v2/pins/desktop-kotak-70.jpg) |
| 72% | [15052 px](parity/reference/pins/desktop-order-72.jpg) | [11895 px](parity/before/pins/desktop-kotak-72.jpg) | [15052 px](parity/v2/pins/desktop-kotak-72.jpg) |
| 74% | [15127 px](parity/reference/pins/desktop-order-74.jpg) | [11970 px](parity/before/pins/desktop-kotak-74.jpg) | [15127 px](parity/v2/pins/desktop-kotak-74.jpg) |
| 76% | [15203 px](parity/reference/pins/desktop-order-76.jpg) | [12046 px](parity/before/pins/desktop-kotak-76.jpg) | [15203 px](parity/v2/pins/desktop-kotak-76.jpg) |
| 78% | [15278 px](parity/reference/pins/desktop-order-78.jpg) | [12121 px](parity/before/pins/desktop-kotak-78.jpg) | [15278 px](parity/v2/pins/desktop-kotak-78.jpg) |
| 80% | [15354 px](parity/reference/pins/desktop-order-80.jpg) | [12197 px](parity/before/pins/desktop-kotak-80.jpg) | [15354 px](parity/v2/pins/desktop-kotak-80.jpg) |
| 82% | [15430 px](parity/reference/pins/desktop-order-82.jpg) | [12273 px](parity/before/pins/desktop-kotak-82.jpg) | [15430 px](parity/v2/pins/desktop-kotak-82.jpg) |
| 84% | [15505 px](parity/reference/pins/desktop-order-84.jpg) | [12348 px](parity/before/pins/desktop-kotak-84.jpg) | [15505 px](parity/v2/pins/desktop-kotak-84.jpg) |
| 86% | [15581 px](parity/reference/pins/desktop-order-86.jpg) | [12424 px](parity/before/pins/desktop-kotak-86.jpg) | [15581 px](parity/v2/pins/desktop-kotak-86.jpg) |
| 88% | [15656 px](parity/reference/pins/desktop-order-88.jpg) | [12499 px](parity/before/pins/desktop-kotak-88.jpg) | [15656 px](parity/v2/pins/desktop-kotak-88.jpg) |
| 90% | [15732 px](parity/reference/pins/desktop-order-90.jpg) | [12575 px](parity/before/pins/desktop-kotak-90.jpg) | [15732 px](parity/v2/pins/desktop-kotak-90.jpg) |
| 92% | [15808 px](parity/reference/pins/desktop-order-92.jpg) | [12651 px](parity/before/pins/desktop-kotak-92.jpg) | [15808 px](parity/v2/pins/desktop-kotak-92.jpg) |
| 94% | [15883 px](parity/reference/pins/desktop-order-94.jpg) | [12726 px](parity/before/pins/desktop-kotak-94.jpg) | [15883 px](parity/v2/pins/desktop-kotak-94.jpg) |
| 96% | [15959 px](parity/reference/pins/desktop-order-96.jpg) | [12802 px](parity/before/pins/desktop-kotak-96.jpg) | [15959 px](parity/v2/pins/desktop-kotak-96.jpg) |
| 98% | [16034 px](parity/reference/pins/desktop-order-98.jpg) | [12877 px](parity/before/pins/desktop-kotak-98.jpg) | [16034 px](parity/v2/pins/desktop-kotak-98.jpg) |
| 100% | [16110 px](parity/reference/pins/desktop-order-100.jpg) | [12953 px](parity/before/pins/desktop-kotak-100.jpg) | [16110 px](parity/v2/pins/desktop-kotak-100.jpg) |

</details>

<details><summary>Visit · local 2% samples</summary>

| Travel | Public preview | BARA v1 | BARA V2 |
| --- | --- | --- | --- |
| 0% | [18591 px](parity/reference/pins/desktop-visit-0.jpg) | — | [18591 px](parity/v2/pins/desktop-lokasi-0.jpg) |
| 2% | [18611 px](parity/reference/pins/desktop-visit-2.jpg) | — | [18611 px](parity/v2/pins/desktop-lokasi-2.jpg) |
| 4% | [18631 px](parity/reference/pins/desktop-visit-4.jpg) | — | [18631 px](parity/v2/pins/desktop-lokasi-4.jpg) |
| 6% | [18650 px](parity/reference/pins/desktop-visit-6.jpg) | — | [18650 px](parity/v2/pins/desktop-lokasi-6.jpg) |
| 8% | [18670 px](parity/reference/pins/desktop-visit-8.jpg) | — | [18670 px](parity/v2/pins/desktop-lokasi-8.jpg) |
| 10% | [18690 px](parity/reference/pins/desktop-visit-10.jpg) | — | [18690 px](parity/v2/pins/desktop-lokasi-10.jpg) |
| 12% | [18710 px](parity/reference/pins/desktop-visit-12.jpg) | — | [18710 px](parity/v2/pins/desktop-lokasi-12.jpg) |
| 14% | [18730 px](parity/reference/pins/desktop-visit-14.jpg) | — | [18730 px](parity/v2/pins/desktop-lokasi-14.jpg) |
| 16% | [18749 px](parity/reference/pins/desktop-visit-16.jpg) | — | [18749 px](parity/v2/pins/desktop-lokasi-16.jpg) |
| 18% | [18769 px](parity/reference/pins/desktop-visit-18.jpg) | — | [18769 px](parity/v2/pins/desktop-lokasi-18.jpg) |
| 20% | [18789 px](parity/reference/pins/desktop-visit-20.jpg) | — | [18789 px](parity/v2/pins/desktop-lokasi-20.jpg) |
| 22% | [18809 px](parity/reference/pins/desktop-visit-22.jpg) | — | [18809 px](parity/v2/pins/desktop-lokasi-22.jpg) |
| 24% | [18829 px](parity/reference/pins/desktop-visit-24.jpg) | — | [18829 px](parity/v2/pins/desktop-lokasi-24.jpg) |
| 26% | [18848 px](parity/reference/pins/desktop-visit-26.jpg) | — | [18848 px](parity/v2/pins/desktop-lokasi-26.jpg) |
| 28% | [18868 px](parity/reference/pins/desktop-visit-28.jpg) | — | [18868 px](parity/v2/pins/desktop-lokasi-28.jpg) |
| 30% | [18888 px](parity/reference/pins/desktop-visit-30.jpg) | — | [18888 px](parity/v2/pins/desktop-lokasi-30.jpg) |
| 32% | [18908 px](parity/reference/pins/desktop-visit-32.jpg) | — | [18908 px](parity/v2/pins/desktop-lokasi-32.jpg) |
| 34% | [18928 px](parity/reference/pins/desktop-visit-34.jpg) | — | [18928 px](parity/v2/pins/desktop-lokasi-34.jpg) |
| 36% | [18947 px](parity/reference/pins/desktop-visit-36.jpg) | — | [18947 px](parity/v2/pins/desktop-lokasi-36.jpg) |
| 38% | [18967 px](parity/reference/pins/desktop-visit-38.jpg) | — | [18967 px](parity/v2/pins/desktop-lokasi-38.jpg) |
| 40% | [18987 px](parity/reference/pins/desktop-visit-40.jpg) | — | [18987 px](parity/v2/pins/desktop-lokasi-40.jpg) |
| 42% | [19007 px](parity/reference/pins/desktop-visit-42.jpg) | — | [19007 px](parity/v2/pins/desktop-lokasi-42.jpg) |
| 44% | [19027 px](parity/reference/pins/desktop-visit-44.jpg) | — | [19027 px](parity/v2/pins/desktop-lokasi-44.jpg) |
| 46% | [19046 px](parity/reference/pins/desktop-visit-46.jpg) | — | [19046 px](parity/v2/pins/desktop-lokasi-46.jpg) |
| 48% | [19066 px](parity/reference/pins/desktop-visit-48.jpg) | — | [19066 px](parity/v2/pins/desktop-lokasi-48.jpg) |
| 50% | [19086 px](parity/reference/pins/desktop-visit-50.jpg) | — | [19086 px](parity/v2/pins/desktop-lokasi-50.jpg) |
| 52% | [19106 px](parity/reference/pins/desktop-visit-52.jpg) | — | [19106 px](parity/v2/pins/desktop-lokasi-52.jpg) |
| 54% | [19126 px](parity/reference/pins/desktop-visit-54.jpg) | — | [19126 px](parity/v2/pins/desktop-lokasi-54.jpg) |
| 56% | [19145 px](parity/reference/pins/desktop-visit-56.jpg) | — | [19145 px](parity/v2/pins/desktop-lokasi-56.jpg) |
| 58% | [19165 px](parity/reference/pins/desktop-visit-58.jpg) | — | [19165 px](parity/v2/pins/desktop-lokasi-58.jpg) |
| 60% | [19185 px](parity/reference/pins/desktop-visit-60.jpg) | — | [19185 px](parity/v2/pins/desktop-lokasi-60.jpg) |
| 62% | [19205 px](parity/reference/pins/desktop-visit-62.jpg) | — | [19205 px](parity/v2/pins/desktop-lokasi-62.jpg) |
| 64% | [19225 px](parity/reference/pins/desktop-visit-64.jpg) | — | [19225 px](parity/v2/pins/desktop-lokasi-64.jpg) |
| 66% | [19244 px](parity/reference/pins/desktop-visit-66.jpg) | — | [19244 px](parity/v2/pins/desktop-lokasi-66.jpg) |
| 68% | [19264 px](parity/reference/pins/desktop-visit-68.jpg) | — | [19264 px](parity/v2/pins/desktop-lokasi-68.jpg) |
| 70% | [19284 px](parity/reference/pins/desktop-visit-70.jpg) | — | [19284 px](parity/v2/pins/desktop-lokasi-70.jpg) |
| 72% | [19304 px](parity/reference/pins/desktop-visit-72.jpg) | — | [19304 px](parity/v2/pins/desktop-lokasi-72.jpg) |
| 74% | [19324 px](parity/reference/pins/desktop-visit-74.jpg) | — | [19324 px](parity/v2/pins/desktop-lokasi-74.jpg) |
| 76% | [19343 px](parity/reference/pins/desktop-visit-76.jpg) | — | [19343 px](parity/v2/pins/desktop-lokasi-76.jpg) |
| 78% | [19363 px](parity/reference/pins/desktop-visit-78.jpg) | — | [19363 px](parity/v2/pins/desktop-lokasi-78.jpg) |
| 80% | [19383 px](parity/reference/pins/desktop-visit-80.jpg) | — | [19383 px](parity/v2/pins/desktop-lokasi-80.jpg) |
| 82% | [19403 px](parity/reference/pins/desktop-visit-82.jpg) | — | [19403 px](parity/v2/pins/desktop-lokasi-82.jpg) |
| 84% | [19423 px](parity/reference/pins/desktop-visit-84.jpg) | — | [19423 px](parity/v2/pins/desktop-lokasi-84.jpg) |
| 86% | [19442 px](parity/reference/pins/desktop-visit-86.jpg) | — | [19442 px](parity/v2/pins/desktop-lokasi-86.jpg) |
| 88% | [19462 px](parity/reference/pins/desktop-visit-88.jpg) | — | [19462 px](parity/v2/pins/desktop-lokasi-88.jpg) |
| 90% | [19482 px](parity/reference/pins/desktop-visit-90.jpg) | — | [19482 px](parity/v2/pins/desktop-lokasi-90.jpg) |
| 92% | [19502 px](parity/reference/pins/desktop-visit-92.jpg) | — | [19502 px](parity/v2/pins/desktop-lokasi-92.jpg) |
| 94% | [19522 px](parity/reference/pins/desktop-visit-94.jpg) | — | [19522 px](parity/v2/pins/desktop-lokasi-94.jpg) |
| 96% | [19541 px](parity/reference/pins/desktop-visit-96.jpg) | — | [19541 px](parity/v2/pins/desktop-lokasi-96.jpg) |
| 98% | [19561 px](parity/reference/pins/desktop-visit-98.jpg) | — | [19561 px](parity/v2/pins/desktop-lokasi-98.jpg) |
| 100% | [19581 px](parity/reference/pins/desktop-visit-100.jpg) | — | [19581 px](parity/v2/pins/desktop-lokasi-100.jpg) |

</details>

## mobile · 390 × 844

[Public preview video](parity/reference/mobile.webm) · [BARA v1 video](parity/before/mobile.webm) · [BARA V2 video](build/video/v2/mobile.webm)

### Scene position / height / pinned travel

| Stage | [Public preview](parity/reference/mobile.json) | [BARA v1](parity/before/mobile.json) | [BARA V2](parity/v2/mobile.json) |
| --- | --- | --- | --- |
| Selection | 0 / 2279 / 1435 | 0 / 844 / 0 | 0 / 2279 / 1435 |
| Menu | 0 / 2279 / 1435 | 844 / 966 / 0 | 0 / 2279 / 1435 |
| Method | 2279 / 9284 / 8440 | 1810 / 6752 / 5908 | 2279 / 9284 / 8440 |
| Packing | 11563 / 4389 / 3545 | 8562 / 4389 / 3545 | 11563 / 4389 / 3545 |
| Pantry | 15952 / 1649 / 0 | 12950 / 1372 / 0 | 15952 / 1649 / 0 |
| Visit | 17601 / 1772 / 928 | 14322 / 613 / 0 | 17601 / 1772 / 928 |
| Page travel | 18529 | 14728 | 18529 |

| Moment | Public preview | BARA v1 | BARA V2 |
| --- | --- | --- | --- |
| start | ![Public preview start](parity/reference/mobile-start.jpg)<br>0 px | ![BARA v1 start](parity/before/mobile-start.jpg)<br>0 px | ![BARA V2 start](parity/v2/mobile-start.jpg)<br>0 px |
| swap-move | ![Public preview swap-move](parity/reference/mobile-swap-move.jpg)<br>0 px | ![BARA v1 swap-move](parity/before/mobile-swap-move.jpg)<br>0 px | ![BARA V2 swap-move](parity/v2/mobile-swap-move.jpg)<br>0 px |
| swap | ![Public preview swap](parity/reference/mobile-swap.jpg)<br>0 px | ![BARA v1 swap](parity/before/mobile-swap.jpg)<br>0 px | ![BARA V2 swap](parity/v2/mobile-swap.jpg)<br>0 px |
| add-move | ![Public preview add-move](parity/reference/mobile-add-move.jpg)<br>0 px | ![BARA v1 add-move](parity/before/mobile-add-move.jpg)<br>0 px | ![BARA V2 add-move](parity/v2/mobile-add-move.jpg)<br>0 px |
| add | ![Public preview add](parity/reference/mobile-add.jpg)<br>0 px | ![BARA v1 add](parity/before/mobile-add.jpg)<br>0 px | ![BARA V2 add](parity/v2/mobile-add.jpg)<br>0 px |
| menu | ![Public preview menu](parity/reference/mobile-menu.jpg)<br>1435 px | ![BARA v1 menu](parity/before/mobile-menu.jpg)<br>843 px | ![BARA V2 menu](parity/v2/mobile-menu.jpg)<br>1433 px |
| row | ![Public preview row](parity/reference/mobile-row.jpg)<br>1435 px | ![BARA v1 row](parity/before/mobile-row.jpg)<br>0 px | ![BARA V2 row](parity/v2/mobile-row.jpg)<br>0 px |
| flour | ![Public preview flour](parity/reference/mobile-flour.jpg)<br>3224 px | ![BARA v1 flour](parity/before/mobile-flour.jpg)<br>2471 px | ![BARA V2 flour](parity/v2/mobile-flour.jpg)<br>3223 px |
| basil | ![Public preview basil](parity/reference/mobile-basil.jpg)<br>6583 px | ![BARA v1 basil](parity/before/mobile-basil.jpg)<br>4822 px | ![BARA V2 basil](parity/v2/mobile-basil.jpg)<br>6582 px |
| oven | ![Public preview oven](parity/reference/mobile-oven.jpg)<br>7596 px | ![BARA v1 oven](parity/before/mobile-oven.jpg)<br>5531 px | ![BARA V2 oven](parity/v2/mobile-oven.jpg)<br>7595 px |
| cut | ![Public preview cut](parity/reference/mobile-cut.jpg)<br>10128 px | ![BARA v1 cut](parity/before/mobile-cut.jpg)<br>7304 px | ![BARA V2 cut](parity/v2/mobile-cut.jpg)<br>10127 px |
| box | ![Public preview box](parity/reference/mobile-box.jpg)<br>12556 px | ![BARA v1 box](parity/before/mobile-box.jpg)<br>9555 px | ![BARA V2 box](parity/v2/mobile-box.jpg)<br>12554 px |
| stamp | ![Public preview stamp](parity/reference/mobile-stamp.jpg)<br>13974 px | ![BARA v1 stamp](parity/before/mobile-stamp.jpg)<br>10972 px | ![BARA V2 stamp](parity/v2/mobile-stamp.jpg)<br>13973 px |
| pantry | ![Public preview pantry](parity/reference/mobile-pantry.jpg)<br>16142 px | ![BARA v1 pantry](parity/before/mobile-pantry.jpg)<br>13140 px | ![BARA V2 pantry](parity/v2/mobile-pantry.jpg)<br>16142 px |
| pin | — | ![BARA v1 pin](parity/before/mobile-pin.jpg)<br>12909 px | ![BARA V2 pin](parity/v2/mobile-pin.jpg)<br>15927 px |
| lid | ![Public preview lid](parity/reference/mobile-lid.jpg)<br>18529 px | ![BARA v1 lid](parity/before/mobile-lid.jpg)<br>14728 px | ![BARA V2 lid](parity/v2/mobile-lid.jpg)<br>18529 px |
| return | ![Public preview return](parity/reference/mobile-return.jpg)<br>0 px | ![BARA v1 return](parity/before/mobile-return.jpg)<br>0 px | ![BARA V2 return](parity/v2/mobile-return.jpg)<br>0 px |

### Placement in % of viewport · x / y / width / height

| Element | Public preview | BARA v1 | BARA V2 |
| --- | --- | --- | --- |
| header | 0 / 0 / 100 / 9.7 | 0 / 0 / 100 / 8.5 | 0 / 0 / 100 / 9.7 |
| headline | 5.1 / 14.8 / 89.7 / 6.3 | 0 / 17.6 / 100 / 15.6 | 4 / 13.3 / 92 / 6.1 |
| pizza | -16.8 / 42.9 / 133.6 / 61.7 | 13 / 35.7 / 74 / 34.2 | -9.5 / 45 / 119 / 55 |
| thumb | 83.6 / 92.4 / 11.3 / 5.2 | 85.4 / 50 / 12.1 / 5.6 | 84.7 / 91.8 / 11.3 / 5.2 |
| cta | 26 / 92.4 / 48.1 / 4.8 | 7.8 / 80.7 / 84.4 / 6.6 | 22 / 91.8 / 56 / 5.2 |
| menu | 5.1 / 16.5 / 89.7 / 8.4 | 5.1 / 8.6 / 89.7 / 5.3 | 13 / 13.9 / 74 / 3.4 |
| method | 5.1 / 14.9 / 89.7 / 4.4 | 5.1 / 19.2 / 89.7 / 4.2 | 5.1 / 12.3 / 89.7 / 4.1 |
| rail | — | 4.9 / 25.3 / 90.3 / 5.2 | 4.9 / 18.2 / 90.3 / 5.2 |
| step | — | 4.9 / 25.4 / 11.3 / 5.2 | 4.9 / 18.2 / 11.3 / 5.2 |
| caption | 5.1 / 24.3 / 89.7 / 2.7 | 5.1 / 32.2 / 89.7 / 5.9 | 5.1 / 25.0 / 89.7 / 9.3 |
| board | 19.3 / 32.1 / 61.4 / 64.5 | 6 / 48.6 / 88 / 40.7 | 20.3 / 33.1 / 59.4 / 62.4 |
| packing | 5.1 / 14.9 / 89.7 / 4.4 | 5.1 / 63.6 / 89.7 / 11.3 | 5.1 / 9.7 / 89.7 / 7.9 |
| map | 5.1 / -9.1 / 89.7 / 13.9 | 5.1 / -13.9 / 89.7 / 21.3 | 5.1 / -3.8 / 89.7 / 13.1 |
| footer | 0 / -110 / 100 / 210 | 0 / 24.5 / 100 / 75.5 | 5 / 20 / 90 / 66 |

Bounds include alpha and transforms. The v2 board reading includes the rotated paddle. In v1 the work surface was circular. Footer measures the entire visit parent in the preview and just the print in BARA. The map row measures its headline at the pantry marker.

### Type · size / line height / tracking / weight · maximum width

| Element | Public preview | BARA v1 | BARA V2 |
| --- | --- | --- | --- |
| header | 16px / 24px / normal / 400 · 1920px | 16px / 24px / normal / 500 · 1920px | 16px / 24px / normal / 500 · 1920px |
| headline | 54 / 52.92px / -0.64px / 400 · none | 55.2px / 55.752px / -1.2696px / 760 · none | 39 / 39px / -1.755px / 730 · none |
| cta | 11px / 16.5px / 0.88px / 800 · none | 14.235px / 18.5055px / normal / 750 · 100% | 10.725px / 13.9425px / 0.482625px / 750 · none |
| menu | 36px / 35.28px / -1.44px / 400 · none | 44px / 44.88px / -1.144px / 730 · none | 28.86px / 28.2828px / -1.1544px / 730 · none |
| method | 38px / 37.24px / -1.52px / 400 · none | 35.1px / 35.802px / -0.9126px / 730 · 351px | 35.1px / 34.398px / -1.404px / 730 · none |
| rail | — · — | 16px / 24px / normal / 500 · none | 16px / 24px / normal / 500 · 840px |
| step | — · — | 16px / 24px / normal / 500 · none | 16px / 24px / normal / 500 · none |
| caption | 15 / 22.5px / normal / 400 · none | 15 / 23.312px / normal / 500 · none | 14.7 / 21.344px / normal / 500 · none |
| packing | 38px / 37.24px / -1.52px / 400 · none | 46.8px / 47.736px / -1.2168px / 730 · none | 32.76px / 33.4152px / -0.85176px / 730 · none |
| map | 40px / 39.2px / -1.8px / 400 · none | 44px / 44.88px / -1.144px / 730 · 704px | 37.6px / 36.848px / -1.6168px / 730 · 526.4px |

### Column and spacing check

[Measured v2 grid and drawer](parity/v2/details.json). The menu has 11.7 px outer gutters, 176.0 px columns, 7.8px between columns, 135 px plates and a 390 px drawer. Actual group width is 366.6 px.

| Vertical distance in px | Public preview | BARA v1 | BARA V2 |
| --- | --- | --- | --- |
| Header bottom to name | 42.9 | 76.6 | 30.4 |
| Name bottom to pizza | 184.4 | 20.5 | 215.9 |
| Order button to lower edge | 24.0 | 106.7 | 25.3 |
| Method title to first step | — | 16.0 | 16.0 |

Negative space values indicate overlap of the measured bounds. The local sweep logs include exact target and actual offsets for the [preview](parity/reference/pins/mobile.json), [v1](parity/before/pins/mobile.json) and [v2](parity/v2/pins/mobile.json).

### Step changes during wheel travel

First observed scroll position for each step. Step 1 is already active before entry. Sampling and smoothing can shift later readings by about one wheel increment. The phone preview exposes step state without showing its rail.

| Stage | Public preview | BARA v1 | BARA V2 |
| --- | --- | --- | --- |
| 1 | 120 | 72 | 78 |
| 2 | 3455 | 2618 | 3519 |
| 3 | 4066 | 3144 | 4153 |
| 4 | 4752 | 3618 | 4781 |
| 5 | 5428 | 4027 | 5489 |
| 6 | 6169 | 4612 | 6114 |
| 7 | 6790 | 4981 | 6854 |
| 8 | 8458 | 6159 | 8487 |

<details><summary>Page samples at matching percentages</summary>

| Moment | Public preview | BARA v1 | BARA V2 |
| --- | --- | --- | --- |
| 00 | ![Public preview 00](parity/reference/mobile-00.jpg)<br>0 px | ![BARA v1 00](parity/before/mobile-00.jpg)<br>0 px | ![BARA V2 00](parity/v2/mobile-00.jpg)<br>0 px |
| 02 | ![Public preview 02](parity/reference/mobile-02.jpg)<br>371 px | — | ![BARA V2 02](parity/v2/mobile-02.jpg)<br>370 px |
| 04 | ![Public preview 04](parity/reference/mobile-04.jpg)<br>741 px | — | ![BARA V2 04](parity/v2/mobile-04.jpg)<br>740 px |
| 05 | ![Public preview 05](parity/reference/mobile-05.jpg)<br>926 px | ![BARA v1 05](parity/before/mobile-05.jpg)<br>736 px | ![BARA V2 05](parity/v2/mobile-05.jpg)<br>924 px |
| 06 | ![Public preview 06](parity/reference/mobile-06.jpg)<br>1112 px | — | ![BARA V2 06](parity/v2/mobile-06.jpg)<br>1110 px |
| 10 | ![Public preview 10](parity/reference/mobile-10.jpg)<br>1853 px | ![BARA v1 10](parity/before/mobile-10.jpg)<br>1473 px | ![BARA V2 10](parity/v2/mobile-10.jpg)<br>1851 px |
| 14 | ![Public preview 14](parity/reference/mobile-14.jpg)<br>2594 px | ![BARA v1 14](parity/before/mobile-14.jpg)<br>2061 px | ![BARA V2 14](parity/v2/mobile-14.jpg)<br>2593 px |
| 15 | ![Public preview 15](parity/reference/mobile-15.jpg)<br>2779 px | ![BARA v1 15](parity/before/mobile-15.jpg)<br>2208 px | ![BARA V2 15](parity/v2/mobile-15.jpg)<br>2778 px |
| 16 | ![Public preview 16](parity/reference/mobile-16.jpg)<br>2965 px | ![BARA v1 16](parity/before/mobile-16.jpg)<br>2356 px | ![BARA V2 16](parity/v2/mobile-16.jpg)<br>2964 px |
| 18 | ![Public preview 18](parity/reference/mobile-18.jpg)<br>3335 px | ![BARA v1 18](parity/before/mobile-18.jpg)<br>2650 px | ![BARA V2 18](parity/v2/mobile-18.jpg)<br>3333 px |
| 20 | ![Public preview 20](parity/reference/mobile-20.jpg)<br>3706 px | ![BARA v1 20](parity/before/mobile-20.jpg)<br>2945 px | ![BARA V2 20](parity/v2/mobile-20.jpg)<br>3705 px |
| 22 | ![Public preview 22](parity/reference/mobile-22.jpg)<br>4076 px | ![BARA v1 22](parity/before/mobile-22.jpg)<br>3240 px | ![BARA V2 22](parity/v2/mobile-22.jpg)<br>4075 px |
| 24 | ![Public preview 24](parity/reference/mobile-24.jpg)<br>4447 px | ![BARA v1 24](parity/before/mobile-24.jpg)<br>3534 px | ![BARA V2 24](parity/v2/mobile-24.jpg)<br>4446 px |
| 25 | ![Public preview 25](parity/reference/mobile-25.jpg)<br>4632 px | ![BARA v1 25](parity/before/mobile-25.jpg)<br>3682 px | ![BARA V2 25](parity/v2/mobile-25.jpg)<br>4631 px |
| 26 | ![Public preview 26](parity/reference/mobile-26.jpg)<br>4818 px | ![BARA v1 26](parity/before/mobile-26.jpg)<br>3829 px | ![BARA V2 26](parity/v2/mobile-26.jpg)<br>4817 px |
| 28 | ![Public preview 28](parity/reference/mobile-28.jpg)<br>5188 px | ![BARA v1 28](parity/before/mobile-28.jpg)<br>4123 px | ![BARA V2 28](parity/v2/mobile-28.jpg)<br>5187 px |
| 30 | ![Public preview 30](parity/reference/mobile-30.jpg)<br>5559 px | ![BARA v1 30](parity/before/mobile-30.jpg)<br>4417 px | ![BARA V2 30](parity/v2/mobile-30.jpg)<br>5558 px |
| 32 | ![Public preview 32](parity/reference/mobile-32.jpg)<br>5929 px | ![BARA v1 32](parity/before/mobile-32.jpg)<br>4713 px | ![BARA V2 32](parity/v2/mobile-32.jpg)<br>5928 px |
| 34 | ![Public preview 34](parity/reference/mobile-34.jpg)<br>6300 px | ![BARA v1 34](parity/before/mobile-34.jpg)<br>5007 px | ![BARA V2 34](parity/v2/mobile-34.jpg)<br>6299 px |
| 35 | ![Public preview 35](parity/reference/mobile-35.jpg)<br>6485 px | ![BARA v1 35](parity/before/mobile-35.jpg)<br>5155 px | ![BARA V2 35](parity/v2/mobile-35.jpg)<br>6483 px |
| 36 | ![Public preview 36](parity/reference/mobile-36.jpg)<br>6670 px | ![BARA v1 36](parity/before/mobile-36.jpg)<br>5302 px | ![BARA V2 36](parity/v2/mobile-36.jpg)<br>6669 px |
| 38 | ![Public preview 38](parity/reference/mobile-38.jpg)<br>7041 px | ![BARA v1 38](parity/before/mobile-38.jpg)<br>5596 px | ![BARA V2 38](parity/v2/mobile-38.jpg)<br>7040 px |
| 40 | ![Public preview 40](parity/reference/mobile-40.jpg)<br>7412 px | ![BARA v1 40](parity/before/mobile-40.jpg)<br>5891 px | ![BARA V2 40](parity/v2/mobile-40.jpg)<br>7411 px |
| 42 | ![Public preview 42](parity/reference/mobile-42.jpg)<br>7782 px | ![BARA v1 42](parity/before/mobile-42.jpg)<br>6185 px | ![BARA V2 42](parity/v2/mobile-42.jpg)<br>7780 px |
| 44 | ![Public preview 44](parity/reference/mobile-44.jpg)<br>8153 px | ![BARA v1 44](parity/before/mobile-44.jpg)<br>6479 px | ![BARA V2 44](parity/v2/mobile-44.jpg)<br>8152 px |
| 45 | ![Public preview 45](parity/reference/mobile-45.jpg)<br>8338 px | ![BARA v1 45](parity/before/mobile-45.jpg)<br>6628 px | ![BARA V2 45](parity/v2/mobile-45.jpg)<br>8336 px |
| 46 | ![Public preview 46](parity/reference/mobile-46.jpg)<br>8523 px | ![BARA v1 46](parity/before/mobile-46.jpg)<br>6775 px | ![BARA V2 46](parity/v2/mobile-46.jpg)<br>8522 px |
| 48 | ![Public preview 48](parity/reference/mobile-48.jpg)<br>8894 px | ![BARA v1 48](parity/before/mobile-48.jpg)<br>7069 px | ![BARA V2 48](parity/v2/mobile-48.jpg)<br>8893 px |
| 50 | ![Public preview 50](parity/reference/mobile-50.jpg)<br>9265 px | ![BARA v1 50](parity/before/mobile-50.jpg)<br>7364 px | ![BARA V2 50](parity/v2/mobile-50.jpg)<br>9264 px |
| 52 | ![Public preview 52](parity/reference/mobile-52.jpg)<br>9635 px | ![BARA v1 52](parity/before/mobile-52.jpg)<br>7659 px | ![BARA V2 52](parity/v2/mobile-52.jpg)<br>9634 px |
| 54 | ![Public preview 54](parity/reference/mobile-54.jpg)<br>10006 px | — | ![BARA V2 54](parity/v2/mobile-54.jpg)<br>10005 px |
| 55 | ![Public preview 55](parity/reference/mobile-55.jpg)<br>10191 px | ![BARA v1 55](parity/before/mobile-55.jpg)<br>8100 px | ![BARA V2 55](parity/v2/mobile-55.jpg)<br>10190 px |
| 56 | ![Public preview 56](parity/reference/mobile-56.jpg)<br>10376 px | — | ![BARA V2 56](parity/v2/mobile-56.jpg)<br>10375 px |
| 60 | ![Public preview 60](parity/reference/mobile-60.jpg)<br>11117 px | ![BARA v1 60](parity/before/mobile-60.jpg)<br>8837 px | ![BARA V2 60](parity/v2/mobile-60.jpg)<br>11116 px |
| 62 | — | ![BARA v1 62](parity/before/mobile-62.jpg)<br>9130 px | — |
| 64 | ![Public preview 64](parity/reference/mobile-64.jpg)<br>11859 px | ![BARA v1 64](parity/before/mobile-64.jpg)<br>9425 px | ![BARA V2 64](parity/v2/mobile-64.jpg)<br>11858 px |
| 65 | ![Public preview 65](parity/reference/mobile-65.jpg)<br>12044 px | ![BARA v1 65](parity/before/mobile-65.jpg)<br>9573 px | ![BARA V2 65](parity/v2/mobile-65.jpg)<br>12043 px |
| 66 | ![Public preview 66](parity/reference/mobile-66.jpg)<br>12229 px | ![BARA v1 66](parity/before/mobile-66.jpg)<br>9719 px | ![BARA V2 66](parity/v2/mobile-66.jpg)<br>12227 px |
| 68 | ![Public preview 68](parity/reference/mobile-68.jpg)<br>12600 px | ![BARA v1 68](parity/before/mobile-68.jpg)<br>10014 px | ![BARA V2 68](parity/v2/mobile-68.jpg)<br>12599 px |
| 70 | ![Public preview 70](parity/reference/mobile-70.jpg)<br>12970 px | ![BARA v1 70](parity/before/mobile-70.jpg)<br>10309 px | ![BARA V2 70](parity/v2/mobile-70.jpg)<br>12969 px |
| 72 | ![Public preview 72](parity/reference/mobile-72.jpg)<br>13341 px | ![BARA v1 72](parity/before/mobile-72.jpg)<br>10603 px | ![BARA V2 72](parity/v2/mobile-72.jpg)<br>13340 px |
| 74 | ![Public preview 74](parity/reference/mobile-74.jpg)<br>13711 px | ![BARA v1 74](parity/before/mobile-74.jpg)<br>10898 px | ![BARA V2 74](parity/v2/mobile-74.jpg)<br>13710 px |
| 75 | ![Public preview 75](parity/reference/mobile-75.jpg)<br>13897 px | ![BARA v1 75](parity/before/mobile-75.jpg)<br>11045 px | ![BARA V2 75](parity/v2/mobile-75.jpg)<br>13896 px |
| 76 | ![Public preview 76](parity/reference/mobile-76.jpg)<br>14082 px | ![BARA v1 76](parity/before/mobile-76.jpg)<br>11193 px | ![BARA V2 76](parity/v2/mobile-76.jpg)<br>14081 px |
| 78 | ![Public preview 78](parity/reference/mobile-78.jpg)<br>14453 px | ![BARA v1 78](parity/before/mobile-78.jpg)<br>11487 px | ![BARA V2 78](parity/v2/mobile-78.jpg)<br>14452 px |
| 80 | ![Public preview 80](parity/reference/mobile-80.jpg)<br>14823 px | ![BARA v1 80](parity/before/mobile-80.jpg)<br>11781 px | ![BARA V2 80](parity/v2/mobile-80.jpg)<br>14822 px |
| 82 | — | ![BARA v1 82](parity/before/mobile-82.jpg)<br>12076 px | — |
| 85 | ![Public preview 85](parity/reference/mobile-85.jpg)<br>15750 px | ![BARA v1 85](parity/before/mobile-85.jpg)<br>12518 px | ![BARA V2 85](parity/v2/mobile-85.jpg)<br>15748 px |
| 90 | ![Public preview 90](parity/reference/mobile-90.jpg)<br>16676 px | ![BARA v1 90](parity/before/mobile-90.jpg)<br>13254 px | ![BARA V2 90](parity/v2/mobile-90.jpg)<br>16674 px |
| 95 | ![Public preview 95](parity/reference/mobile-95.jpg)<br>17603 px | ![BARA v1 95](parity/before/mobile-95.jpg)<br>13991 px | ![BARA V2 95](parity/v2/mobile-95.jpg)<br>17601 px |
| 96 | ![Public preview 96](parity/reference/mobile-96.jpg)<br>17788 px | — | ![BARA V2 96](parity/v2/mobile-96.jpg)<br>17787 px |
| 98 | ![Public preview 98](parity/reference/mobile-98.jpg)<br>18158 px | — | ![BARA V2 98](parity/v2/mobile-98.jpg)<br>18157 px |
| 100 | ![Public preview 100](parity/reference/mobile-lid.jpg)<br>18529 px | ![BARA v1 100](parity/before/mobile-lid.jpg)<br>14728 px | ![BARA V2 100](parity/v2/mobile-lid.jpg)<br>18529 px |

</details>

<details><summary>Selection · local 2% samples</summary>

| Travel | Public preview | BARA v1 | BARA V2 |
| --- | --- | --- | --- |
| 0% | [0 px](parity/reference/pins/mobile-top-0.jpg) | — | [0 px](parity/v2/pins/mobile-hero-0.jpg) |
| 2% | [29 px](parity/reference/pins/mobile-top-2.jpg) | — | [29 px](parity/v2/pins/mobile-hero-2.jpg) |
| 4% | [57 px](parity/reference/pins/mobile-top-4.jpg) | — | [57 px](parity/v2/pins/mobile-hero-4.jpg) |
| 6% | [86 px](parity/reference/pins/mobile-top-6.jpg) | — | [86 px](parity/v2/pins/mobile-hero-6.jpg) |
| 8% | [115 px](parity/reference/pins/mobile-top-8.jpg) | — | [115 px](parity/v2/pins/mobile-hero-8.jpg) |
| 10% | [144 px](parity/reference/pins/mobile-top-10.jpg) | — | [144 px](parity/v2/pins/mobile-hero-10.jpg) |
| 12% | [172 px](parity/reference/pins/mobile-top-12.jpg) | — | [172 px](parity/v2/pins/mobile-hero-12.jpg) |
| 14% | [201 px](parity/reference/pins/mobile-top-14.jpg) | — | [201 px](parity/v2/pins/mobile-hero-14.jpg) |
| 16% | [230 px](parity/reference/pins/mobile-top-16.jpg) | — | [230 px](parity/v2/pins/mobile-hero-16.jpg) |
| 18% | [258 px](parity/reference/pins/mobile-top-18.jpg) | — | [258 px](parity/v2/pins/mobile-hero-18.jpg) |
| 20% | [287 px](parity/reference/pins/mobile-top-20.jpg) | — | [287 px](parity/v2/pins/mobile-hero-20.jpg) |
| 22% | [316 px](parity/reference/pins/mobile-top-22.jpg) | — | [316 px](parity/v2/pins/mobile-hero-22.jpg) |
| 24% | [344 px](parity/reference/pins/mobile-top-24.jpg) | — | [344 px](parity/v2/pins/mobile-hero-24.jpg) |
| 26% | [373 px](parity/reference/pins/mobile-top-26.jpg) | — | [373 px](parity/v2/pins/mobile-hero-26.jpg) |
| 28% | [402 px](parity/reference/pins/mobile-top-28.jpg) | — | [402 px](parity/v2/pins/mobile-hero-28.jpg) |
| 30% | [431 px](parity/reference/pins/mobile-top-30.jpg) | — | [431 px](parity/v2/pins/mobile-hero-30.jpg) |
| 32% | [459 px](parity/reference/pins/mobile-top-32.jpg) | — | [459 px](parity/v2/pins/mobile-hero-32.jpg) |
| 34% | [488 px](parity/reference/pins/mobile-top-34.jpg) | — | [488 px](parity/v2/pins/mobile-hero-34.jpg) |
| 36% | [517 px](parity/reference/pins/mobile-top-36.jpg) | — | [517 px](parity/v2/pins/mobile-hero-36.jpg) |
| 38% | [545 px](parity/reference/pins/mobile-top-38.jpg) | — | [545 px](parity/v2/pins/mobile-hero-38.jpg) |
| 40% | [574 px](parity/reference/pins/mobile-top-40.jpg) | — | [574 px](parity/v2/pins/mobile-hero-40.jpg) |
| 42% | [603 px](parity/reference/pins/mobile-top-42.jpg) | — | [603 px](parity/v2/pins/mobile-hero-42.jpg) |
| 44% | [631 px](parity/reference/pins/mobile-top-44.jpg) | — | [631 px](parity/v2/pins/mobile-hero-44.jpg) |
| 46% | [660 px](parity/reference/pins/mobile-top-46.jpg) | — | [660 px](parity/v2/pins/mobile-hero-46.jpg) |
| 48% | [689 px](parity/reference/pins/mobile-top-48.jpg) | — | [689 px](parity/v2/pins/mobile-hero-48.jpg) |
| 50% | [718 px](parity/reference/pins/mobile-top-50.jpg) | — | [718 px](parity/v2/pins/mobile-hero-50.jpg) |
| 52% | [746 px](parity/reference/pins/mobile-top-52.jpg) | — | [746 px](parity/v2/pins/mobile-hero-52.jpg) |
| 54% | [775 px](parity/reference/pins/mobile-top-54.jpg) | — | [775 px](parity/v2/pins/mobile-hero-54.jpg) |
| 56% | [804 px](parity/reference/pins/mobile-top-56.jpg) | — | [804 px](parity/v2/pins/mobile-hero-56.jpg) |
| 58% | [832 px](parity/reference/pins/mobile-top-58.jpg) | — | [832 px](parity/v2/pins/mobile-hero-58.jpg) |
| 60% | [861 px](parity/reference/pins/mobile-top-60.jpg) | — | [861 px](parity/v2/pins/mobile-hero-60.jpg) |
| 62% | [890 px](parity/reference/pins/mobile-top-62.jpg) | — | [890 px](parity/v2/pins/mobile-hero-62.jpg) |
| 64% | [918 px](parity/reference/pins/mobile-top-64.jpg) | — | [918 px](parity/v2/pins/mobile-hero-64.jpg) |
| 66% | [947 px](parity/reference/pins/mobile-top-66.jpg) | — | [947 px](parity/v2/pins/mobile-hero-66.jpg) |
| 68% | [976 px](parity/reference/pins/mobile-top-68.jpg) | — | [976 px](parity/v2/pins/mobile-hero-68.jpg) |
| 70% | [1005 px](parity/reference/pins/mobile-top-70.jpg) | — | [1005 px](parity/v2/pins/mobile-hero-70.jpg) |
| 72% | [1033 px](parity/reference/pins/mobile-top-72.jpg) | — | [1033 px](parity/v2/pins/mobile-hero-72.jpg) |
| 74% | [1062 px](parity/reference/pins/mobile-top-74.jpg) | — | [1062 px](parity/v2/pins/mobile-hero-74.jpg) |
| 76% | [1091 px](parity/reference/pins/mobile-top-76.jpg) | — | [1091 px](parity/v2/pins/mobile-hero-76.jpg) |
| 78% | [1119 px](parity/reference/pins/mobile-top-78.jpg) | — | [1119 px](parity/v2/pins/mobile-hero-78.jpg) |
| 80% | [1148 px](parity/reference/pins/mobile-top-80.jpg) | — | [1148 px](parity/v2/pins/mobile-hero-80.jpg) |
| 82% | [1177 px](parity/reference/pins/mobile-top-82.jpg) | — | [1177 px](parity/v2/pins/mobile-hero-82.jpg) |
| 84% | [1205 px](parity/reference/pins/mobile-top-84.jpg) | — | [1205 px](parity/v2/pins/mobile-hero-84.jpg) |
| 86% | [1234 px](parity/reference/pins/mobile-top-86.jpg) | — | [1234 px](parity/v2/pins/mobile-hero-86.jpg) |
| 88% | [1263 px](parity/reference/pins/mobile-top-88.jpg) | — | [1263 px](parity/v2/pins/mobile-hero-88.jpg) |
| 90% | [1292 px](parity/reference/pins/mobile-top-90.jpg) | — | [1292 px](parity/v2/pins/mobile-hero-90.jpg) |
| 92% | [1320 px](parity/reference/pins/mobile-top-92.jpg) | — | [1320 px](parity/v2/pins/mobile-hero-92.jpg) |
| 94% | [1349 px](parity/reference/pins/mobile-top-94.jpg) | — | [1349 px](parity/v2/pins/mobile-hero-94.jpg) |
| 96% | [1378 px](parity/reference/pins/mobile-top-96.jpg) | — | [1378 px](parity/v2/pins/mobile-hero-96.jpg) |
| 98% | [1406 px](parity/reference/pins/mobile-top-98.jpg) | — | [1406 px](parity/v2/pins/mobile-hero-98.jpg) |
| 100% | [1435 px](parity/reference/pins/mobile-top-100.jpg) | — | [1435 px](parity/v2/pins/mobile-hero-100.jpg) |

</details>

<details><summary>Method · local 2% samples</summary>

| Travel | Public preview | BARA v1 | BARA V2 |
| --- | --- | --- | --- |
| 0% | [2279 px](parity/reference/pins/mobile-method-0.jpg) | [1810 px](parity/before/pins/mobile-cara-0.jpg) | [2279 px](parity/v2/pins/mobile-cara-0.jpg) |
| 2% | [2448 px](parity/reference/pins/mobile-method-2.jpg) | [1928 px](parity/before/pins/mobile-cara-2.jpg) | [2448 px](parity/v2/pins/mobile-cara-2.jpg) |
| 4% | [2617 px](parity/reference/pins/mobile-method-4.jpg) | [2046 px](parity/before/pins/mobile-cara-4.jpg) | [2617 px](parity/v2/pins/mobile-cara-4.jpg) |
| 6% | [2785 px](parity/reference/pins/mobile-method-6.jpg) | [2164 px](parity/before/pins/mobile-cara-6.jpg) | [2785 px](parity/v2/pins/mobile-cara-6.jpg) |
| 8% | [2954 px](parity/reference/pins/mobile-method-8.jpg) | [2283 px](parity/before/pins/mobile-cara-8.jpg) | [2954 px](parity/v2/pins/mobile-cara-8.jpg) |
| 10% | [3123 px](parity/reference/pins/mobile-method-10.jpg) | [2401 px](parity/before/pins/mobile-cara-10.jpg) | [3123 px](parity/v2/pins/mobile-cara-10.jpg) |
| 12% | [3292 px](parity/reference/pins/mobile-method-12.jpg) | [2519 px](parity/before/pins/mobile-cara-12.jpg) | [3292 px](parity/v2/pins/mobile-cara-12.jpg) |
| 14% | [3461 px](parity/reference/pins/mobile-method-14.jpg) | [2637 px](parity/before/pins/mobile-cara-14.jpg) | [3461 px](parity/v2/pins/mobile-cara-14.jpg) |
| 16% | [3629 px](parity/reference/pins/mobile-method-16.jpg) | [2755 px](parity/before/pins/mobile-cara-16.jpg) | [3629 px](parity/v2/pins/mobile-cara-16.jpg) |
| 18% | [3798 px](parity/reference/pins/mobile-method-18.jpg) | [2873 px](parity/before/pins/mobile-cara-18.jpg) | [3798 px](parity/v2/pins/mobile-cara-18.jpg) |
| 20% | [3967 px](parity/reference/pins/mobile-method-20.jpg) | [2992 px](parity/before/pins/mobile-cara-20.jpg) | [3967 px](parity/v2/pins/mobile-cara-20.jpg) |
| 22% | [4136 px](parity/reference/pins/mobile-method-22.jpg) | [3110 px](parity/before/pins/mobile-cara-22.jpg) | [4136 px](parity/v2/pins/mobile-cara-22.jpg) |
| 24% | [4305 px](parity/reference/pins/mobile-method-24.jpg) | [3228 px](parity/before/pins/mobile-cara-24.jpg) | [4305 px](parity/v2/pins/mobile-cara-24.jpg) |
| 26% | [4473 px](parity/reference/pins/mobile-method-26.jpg) | [3346 px](parity/before/pins/mobile-cara-26.jpg) | [4473 px](parity/v2/pins/mobile-cara-26.jpg) |
| 28% | [4642 px](parity/reference/pins/mobile-method-28.jpg) | [3464 px](parity/before/pins/mobile-cara-28.jpg) | [4642 px](parity/v2/pins/mobile-cara-28.jpg) |
| 30% | [4811 px](parity/reference/pins/mobile-method-30.jpg) | [3582 px](parity/before/pins/mobile-cara-30.jpg) | [4811 px](parity/v2/pins/mobile-cara-30.jpg) |
| 32% | [4980 px](parity/reference/pins/mobile-method-32.jpg) | [3701 px](parity/before/pins/mobile-cara-32.jpg) | [4980 px](parity/v2/pins/mobile-cara-32.jpg) |
| 34% | [5149 px](parity/reference/pins/mobile-method-34.jpg) | [3819 px](parity/before/pins/mobile-cara-34.jpg) | [5149 px](parity/v2/pins/mobile-cara-34.jpg) |
| 36% | [5317 px](parity/reference/pins/mobile-method-36.jpg) | [3937 px](parity/before/pins/mobile-cara-36.jpg) | [5317 px](parity/v2/pins/mobile-cara-36.jpg) |
| 38% | [5486 px](parity/reference/pins/mobile-method-38.jpg) | [4055 px](parity/before/pins/mobile-cara-38.jpg) | [5486 px](parity/v2/pins/mobile-cara-38.jpg) |
| 40% | [5655 px](parity/reference/pins/mobile-method-40.jpg) | [4173 px](parity/before/pins/mobile-cara-40.jpg) | [5655 px](parity/v2/pins/mobile-cara-40.jpg) |
| 42% | [5824 px](parity/reference/pins/mobile-method-42.jpg) | [4291 px](parity/before/pins/mobile-cara-42.jpg) | [5824 px](parity/v2/pins/mobile-cara-42.jpg) |
| 44% | [5993 px](parity/reference/pins/mobile-method-44.jpg) | [4410 px](parity/before/pins/mobile-cara-44.jpg) | [5993 px](parity/v2/pins/mobile-cara-44.jpg) |
| 46% | [6161 px](parity/reference/pins/mobile-method-46.jpg) | [4528 px](parity/before/pins/mobile-cara-46.jpg) | [6161 px](parity/v2/pins/mobile-cara-46.jpg) |
| 48% | [6330 px](parity/reference/pins/mobile-method-48.jpg) | [4646 px](parity/before/pins/mobile-cara-48.jpg) | [6330 px](parity/v2/pins/mobile-cara-48.jpg) |
| 50% | [6499 px](parity/reference/pins/mobile-method-50.jpg) | [4764 px](parity/before/pins/mobile-cara-50.jpg) | [6499 px](parity/v2/pins/mobile-cara-50.jpg) |
| 52% | [6668 px](parity/reference/pins/mobile-method-52.jpg) | [4882 px](parity/before/pins/mobile-cara-52.jpg) | [6668 px](parity/v2/pins/mobile-cara-52.jpg) |
| 54% | [6837 px](parity/reference/pins/mobile-method-54.jpg) | [5000 px](parity/before/pins/mobile-cara-54.jpg) | [6837 px](parity/v2/pins/mobile-cara-54.jpg) |
| 56% | [7005 px](parity/reference/pins/mobile-method-56.jpg) | [5118 px](parity/before/pins/mobile-cara-56.jpg) | [7005 px](parity/v2/pins/mobile-cara-56.jpg) |
| 58% | [7174 px](parity/reference/pins/mobile-method-58.jpg) | [5237 px](parity/before/pins/mobile-cara-58.jpg) | [7174 px](parity/v2/pins/mobile-cara-58.jpg) |
| 60% | [7343 px](parity/reference/pins/mobile-method-60.jpg) | [5355 px](parity/before/pins/mobile-cara-60.jpg) | [7343 px](parity/v2/pins/mobile-cara-60.jpg) |
| 62% | [7512 px](parity/reference/pins/mobile-method-62.jpg) | [5473 px](parity/before/pins/mobile-cara-62.jpg) | [7512 px](parity/v2/pins/mobile-cara-62.jpg) |
| 64% | [7681 px](parity/reference/pins/mobile-method-64.jpg) | [5591 px](parity/before/pins/mobile-cara-64.jpg) | [7681 px](parity/v2/pins/mobile-cara-64.jpg) |
| 66% | [7849 px](parity/reference/pins/mobile-method-66.jpg) | [5709 px](parity/before/pins/mobile-cara-66.jpg) | [7849 px](parity/v2/pins/mobile-cara-66.jpg) |
| 68% | [8018 px](parity/reference/pins/mobile-method-68.jpg) | [5827 px](parity/before/pins/mobile-cara-68.jpg) | [8018 px](parity/v2/pins/mobile-cara-68.jpg) |
| 70% | [8187 px](parity/reference/pins/mobile-method-70.jpg) | [5946 px](parity/before/pins/mobile-cara-70.jpg) | [8187 px](parity/v2/pins/mobile-cara-70.jpg) |
| 72% | [8356 px](parity/reference/pins/mobile-method-72.jpg) | [6064 px](parity/before/pins/mobile-cara-72.jpg) | [8356 px](parity/v2/pins/mobile-cara-72.jpg) |
| 74% | [8525 px](parity/reference/pins/mobile-method-74.jpg) | [6182 px](parity/before/pins/mobile-cara-74.jpg) | [8525 px](parity/v2/pins/mobile-cara-74.jpg) |
| 76% | [8693 px](parity/reference/pins/mobile-method-76.jpg) | [6300 px](parity/before/pins/mobile-cara-76.jpg) | [8693 px](parity/v2/pins/mobile-cara-76.jpg) |
| 78% | [8862 px](parity/reference/pins/mobile-method-78.jpg) | [6418 px](parity/before/pins/mobile-cara-78.jpg) | [8862 px](parity/v2/pins/mobile-cara-78.jpg) |
| 80% | [9031 px](parity/reference/pins/mobile-method-80.jpg) | [6536 px](parity/before/pins/mobile-cara-80.jpg) | [9031 px](parity/v2/pins/mobile-cara-80.jpg) |
| 82% | [9200 px](parity/reference/pins/mobile-method-82.jpg) | [6655 px](parity/before/pins/mobile-cara-82.jpg) | [9200 px](parity/v2/pins/mobile-cara-82.jpg) |
| 84% | [9369 px](parity/reference/pins/mobile-method-84.jpg) | [6773 px](parity/before/pins/mobile-cara-84.jpg) | [9369 px](parity/v2/pins/mobile-cara-84.jpg) |
| 86% | [9537 px](parity/reference/pins/mobile-method-86.jpg) | [6891 px](parity/before/pins/mobile-cara-86.jpg) | [9537 px](parity/v2/pins/mobile-cara-86.jpg) |
| 88% | [9706 px](parity/reference/pins/mobile-method-88.jpg) | [7009 px](parity/before/pins/mobile-cara-88.jpg) | [9706 px](parity/v2/pins/mobile-cara-88.jpg) |
| 90% | [9875 px](parity/reference/pins/mobile-method-90.jpg) | [7127 px](parity/before/pins/mobile-cara-90.jpg) | [9875 px](parity/v2/pins/mobile-cara-90.jpg) |
| 92% | [10044 px](parity/reference/pins/mobile-method-92.jpg) | [7245 px](parity/before/pins/mobile-cara-92.jpg) | [10044 px](parity/v2/pins/mobile-cara-92.jpg) |
| 94% | [10213 px](parity/reference/pins/mobile-method-94.jpg) | [7364 px](parity/before/pins/mobile-cara-94.jpg) | [10213 px](parity/v2/pins/mobile-cara-94.jpg) |
| 96% | [10381 px](parity/reference/pins/mobile-method-96.jpg) | [7482 px](parity/before/pins/mobile-cara-96.jpg) | [10381 px](parity/v2/pins/mobile-cara-96.jpg) |
| 98% | [10550 px](parity/reference/pins/mobile-method-98.jpg) | [7600 px](parity/before/pins/mobile-cara-98.jpg) | [10550 px](parity/v2/pins/mobile-cara-98.jpg) |
| 100% | [10719 px](parity/reference/pins/mobile-method-100.jpg) | [7718 px](parity/before/pins/mobile-cara-100.jpg) | [10719 px](parity/v2/pins/mobile-cara-100.jpg) |

</details>

<details><summary>Packing · local 2% samples</summary>

| Travel | Public preview | BARA v1 | BARA V2 |
| --- | --- | --- | --- |
| 0% | [11563 px](parity/reference/pins/mobile-order-0.jpg) | [8562 px](parity/before/pins/mobile-kotak-0.jpg) | [11563 px](parity/v2/pins/mobile-kotak-0.jpg) |
| 2% | [11634 px](parity/reference/pins/mobile-order-2.jpg) | [8633 px](parity/before/pins/mobile-kotak-2.jpg) | [11634 px](parity/v2/pins/mobile-kotak-2.jpg) |
| 4% | [11705 px](parity/reference/pins/mobile-order-4.jpg) | [8704 px](parity/before/pins/mobile-kotak-4.jpg) | [11705 px](parity/v2/pins/mobile-kotak-4.jpg) |
| 6% | [11776 px](parity/reference/pins/mobile-order-6.jpg) | [8775 px](parity/before/pins/mobile-kotak-6.jpg) | [11776 px](parity/v2/pins/mobile-kotak-6.jpg) |
| 8% | [11847 px](parity/reference/pins/mobile-order-8.jpg) | [8846 px](parity/before/pins/mobile-kotak-8.jpg) | [11847 px](parity/v2/pins/mobile-kotak-8.jpg) |
| 10% | [11918 px](parity/reference/pins/mobile-order-10.jpg) | [8917 px](parity/before/pins/mobile-kotak-10.jpg) | [11918 px](parity/v2/pins/mobile-kotak-10.jpg) |
| 12% | [11988 px](parity/reference/pins/mobile-order-12.jpg) | [8987 px](parity/before/pins/mobile-kotak-12.jpg) | [11988 px](parity/v2/pins/mobile-kotak-12.jpg) |
| 14% | [12059 px](parity/reference/pins/mobile-order-14.jpg) | [9058 px](parity/before/pins/mobile-kotak-14.jpg) | [12059 px](parity/v2/pins/mobile-kotak-14.jpg) |
| 16% | [12130 px](parity/reference/pins/mobile-order-16.jpg) | [9129 px](parity/before/pins/mobile-kotak-16.jpg) | [12130 px](parity/v2/pins/mobile-kotak-16.jpg) |
| 18% | [12201 px](parity/reference/pins/mobile-order-18.jpg) | [9200 px](parity/before/pins/mobile-kotak-18.jpg) | [12201 px](parity/v2/pins/mobile-kotak-18.jpg) |
| 20% | [12272 px](parity/reference/pins/mobile-order-20.jpg) | [9271 px](parity/before/pins/mobile-kotak-20.jpg) | [12272 px](parity/v2/pins/mobile-kotak-20.jpg) |
| 22% | [12343 px](parity/reference/pins/mobile-order-22.jpg) | [9342 px](parity/before/pins/mobile-kotak-22.jpg) | [12343 px](parity/v2/pins/mobile-kotak-22.jpg) |
| 24% | [12414 px](parity/reference/pins/mobile-order-24.jpg) | [9413 px](parity/before/pins/mobile-kotak-24.jpg) | [12414 px](parity/v2/pins/mobile-kotak-24.jpg) |
| 26% | [12485 px](parity/reference/pins/mobile-order-26.jpg) | [9484 px](parity/before/pins/mobile-kotak-26.jpg) | [12485 px](parity/v2/pins/mobile-kotak-26.jpg) |
| 28% | [12556 px](parity/reference/pins/mobile-order-28.jpg) | [9555 px](parity/before/pins/mobile-kotak-28.jpg) | [12556 px](parity/v2/pins/mobile-kotak-28.jpg) |
| 30% | [12627 px](parity/reference/pins/mobile-order-30.jpg) | [9626 px](parity/before/pins/mobile-kotak-30.jpg) | [12627 px](parity/v2/pins/mobile-kotak-30.jpg) |
| 32% | [12697 px](parity/reference/pins/mobile-order-32.jpg) | [9696 px](parity/before/pins/mobile-kotak-32.jpg) | [12697 px](parity/v2/pins/mobile-kotak-32.jpg) |
| 34% | [12768 px](parity/reference/pins/mobile-order-34.jpg) | [9767 px](parity/before/pins/mobile-kotak-34.jpg) | [12768 px](parity/v2/pins/mobile-kotak-34.jpg) |
| 36% | [12839 px](parity/reference/pins/mobile-order-36.jpg) | [9838 px](parity/before/pins/mobile-kotak-36.jpg) | [12839 px](parity/v2/pins/mobile-kotak-36.jpg) |
| 38% | [12910 px](parity/reference/pins/mobile-order-38.jpg) | [9909 px](parity/before/pins/mobile-kotak-38.jpg) | [12910 px](parity/v2/pins/mobile-kotak-38.jpg) |
| 40% | [12981 px](parity/reference/pins/mobile-order-40.jpg) | [9980 px](parity/before/pins/mobile-kotak-40.jpg) | [12981 px](parity/v2/pins/mobile-kotak-40.jpg) |
| 42% | [13052 px](parity/reference/pins/mobile-order-42.jpg) | [10051 px](parity/before/pins/mobile-kotak-42.jpg) | [13052 px](parity/v2/pins/mobile-kotak-42.jpg) |
| 44% | [13123 px](parity/reference/pins/mobile-order-44.jpg) | [10122 px](parity/before/pins/mobile-kotak-44.jpg) | [13123 px](parity/v2/pins/mobile-kotak-44.jpg) |
| 46% | [13194 px](parity/reference/pins/mobile-order-46.jpg) | [10193 px](parity/before/pins/mobile-kotak-46.jpg) | [13194 px](parity/v2/pins/mobile-kotak-46.jpg) |
| 48% | [13265 px](parity/reference/pins/mobile-order-48.jpg) | [10264 px](parity/before/pins/mobile-kotak-48.jpg) | [13265 px](parity/v2/pins/mobile-kotak-48.jpg) |
| 50% | [13336 px](parity/reference/pins/mobile-order-50.jpg) | [10335 px](parity/before/pins/mobile-kotak-50.jpg) | [13336 px](parity/v2/pins/mobile-kotak-50.jpg) |
| 52% | [13406 px](parity/reference/pins/mobile-order-52.jpg) | [10405 px](parity/before/pins/mobile-kotak-52.jpg) | [13406 px](parity/v2/pins/mobile-kotak-52.jpg) |
| 54% | [13477 px](parity/reference/pins/mobile-order-54.jpg) | [10476 px](parity/before/pins/mobile-kotak-54.jpg) | [13477 px](parity/v2/pins/mobile-kotak-54.jpg) |
| 56% | [13548 px](parity/reference/pins/mobile-order-56.jpg) | [10547 px](parity/before/pins/mobile-kotak-56.jpg) | [13548 px](parity/v2/pins/mobile-kotak-56.jpg) |
| 58% | [13619 px](parity/reference/pins/mobile-order-58.jpg) | [10618 px](parity/before/pins/mobile-kotak-58.jpg) | [13619 px](parity/v2/pins/mobile-kotak-58.jpg) |
| 60% | [13690 px](parity/reference/pins/mobile-order-60.jpg) | [10689 px](parity/before/pins/mobile-kotak-60.jpg) | [13690 px](parity/v2/pins/mobile-kotak-60.jpg) |
| 62% | [13761 px](parity/reference/pins/mobile-order-62.jpg) | [10760 px](parity/before/pins/mobile-kotak-62.jpg) | [13761 px](parity/v2/pins/mobile-kotak-62.jpg) |
| 64% | [13832 px](parity/reference/pins/mobile-order-64.jpg) | [10831 px](parity/before/pins/mobile-kotak-64.jpg) | [13832 px](parity/v2/pins/mobile-kotak-64.jpg) |
| 66% | [13903 px](parity/reference/pins/mobile-order-66.jpg) | [10902 px](parity/before/pins/mobile-kotak-66.jpg) | [13903 px](parity/v2/pins/mobile-kotak-66.jpg) |
| 68% | [13974 px](parity/reference/pins/mobile-order-68.jpg) | [10973 px](parity/before/pins/mobile-kotak-68.jpg) | [13974 px](parity/v2/pins/mobile-kotak-68.jpg) |
| 70% | [14045 px](parity/reference/pins/mobile-order-70.jpg) | [11044 px](parity/before/pins/mobile-kotak-70.jpg) | [14045 px](parity/v2/pins/mobile-kotak-70.jpg) |
| 72% | [14115 px](parity/reference/pins/mobile-order-72.jpg) | [11114 px](parity/before/pins/mobile-kotak-72.jpg) | [14115 px](parity/v2/pins/mobile-kotak-72.jpg) |
| 74% | [14186 px](parity/reference/pins/mobile-order-74.jpg) | [11185 px](parity/before/pins/mobile-kotak-74.jpg) | [14186 px](parity/v2/pins/mobile-kotak-74.jpg) |
| 76% | [14257 px](parity/reference/pins/mobile-order-76.jpg) | [11256 px](parity/before/pins/mobile-kotak-76.jpg) | [14257 px](parity/v2/pins/mobile-kotak-76.jpg) |
| 78% | [14328 px](parity/reference/pins/mobile-order-78.jpg) | [11327 px](parity/before/pins/mobile-kotak-78.jpg) | [14328 px](parity/v2/pins/mobile-kotak-78.jpg) |
| 80% | [14399 px](parity/reference/pins/mobile-order-80.jpg) | [11398 px](parity/before/pins/mobile-kotak-80.jpg) | [14399 px](parity/v2/pins/mobile-kotak-80.jpg) |
| 82% | [14470 px](parity/reference/pins/mobile-order-82.jpg) | [11469 px](parity/before/pins/mobile-kotak-82.jpg) | [14470 px](parity/v2/pins/mobile-kotak-82.jpg) |
| 84% | [14541 px](parity/reference/pins/mobile-order-84.jpg) | [11540 px](parity/before/pins/mobile-kotak-84.jpg) | [14541 px](parity/v2/pins/mobile-kotak-84.jpg) |
| 86% | [14612 px](parity/reference/pins/mobile-order-86.jpg) | [11611 px](parity/before/pins/mobile-kotak-86.jpg) | [14612 px](parity/v2/pins/mobile-kotak-86.jpg) |
| 88% | [14683 px](parity/reference/pins/mobile-order-88.jpg) | [11682 px](parity/before/pins/mobile-kotak-88.jpg) | [14683 px](parity/v2/pins/mobile-kotak-88.jpg) |
| 90% | [14754 px](parity/reference/pins/mobile-order-90.jpg) | [11753 px](parity/before/pins/mobile-kotak-90.jpg) | [14754 px](parity/v2/pins/mobile-kotak-90.jpg) |
| 92% | [14824 px](parity/reference/pins/mobile-order-92.jpg) | [11823 px](parity/before/pins/mobile-kotak-92.jpg) | [14824 px](parity/v2/pins/mobile-kotak-92.jpg) |
| 94% | [14895 px](parity/reference/pins/mobile-order-94.jpg) | [11894 px](parity/before/pins/mobile-kotak-94.jpg) | [14895 px](parity/v2/pins/mobile-kotak-94.jpg) |
| 96% | [14966 px](parity/reference/pins/mobile-order-96.jpg) | [11965 px](parity/before/pins/mobile-kotak-96.jpg) | [14966 px](parity/v2/pins/mobile-kotak-96.jpg) |
| 98% | [15037 px](parity/reference/pins/mobile-order-98.jpg) | [12036 px](parity/before/pins/mobile-kotak-98.jpg) | [15037 px](parity/v2/pins/mobile-kotak-98.jpg) |
| 100% | [15108 px](parity/reference/pins/mobile-order-100.jpg) | [12107 px](parity/before/pins/mobile-kotak-100.jpg) | [15108 px](parity/v2/pins/mobile-kotak-100.jpg) |

</details>

<details><summary>Visit · local 2% samples</summary>

| Travel | Public preview | BARA v1 | BARA V2 |
| --- | --- | --- | --- |
| 0% | [17601 px](parity/reference/pins/mobile-visit-0.jpg) | — | [17601 px](parity/v2/pins/mobile-lokasi-0.jpg) |
| 2% | [17620 px](parity/reference/pins/mobile-visit-2.jpg) | — | [17620 px](parity/v2/pins/mobile-lokasi-2.jpg) |
| 4% | [17638 px](parity/reference/pins/mobile-visit-4.jpg) | — | [17638 px](parity/v2/pins/mobile-lokasi-4.jpg) |
| 6% | [17657 px](parity/reference/pins/mobile-visit-6.jpg) | — | [17657 px](parity/v2/pins/mobile-lokasi-6.jpg) |
| 8% | [17675 px](parity/reference/pins/mobile-visit-8.jpg) | — | [17675 px](parity/v2/pins/mobile-lokasi-8.jpg) |
| 10% | [17694 px](parity/reference/pins/mobile-visit-10.jpg) | — | [17694 px](parity/v2/pins/mobile-lokasi-10.jpg) |
| 12% | [17712 px](parity/reference/pins/mobile-visit-12.jpg) | — | [17712 px](parity/v2/pins/mobile-lokasi-12.jpg) |
| 14% | [17731 px](parity/reference/pins/mobile-visit-14.jpg) | — | [17731 px](parity/v2/pins/mobile-lokasi-14.jpg) |
| 16% | [17749 px](parity/reference/pins/mobile-visit-16.jpg) | — | [17749 px](parity/v2/pins/mobile-lokasi-16.jpg) |
| 18% | [17768 px](parity/reference/pins/mobile-visit-18.jpg) | — | [17768 px](parity/v2/pins/mobile-lokasi-18.jpg) |
| 20% | [17787 px](parity/reference/pins/mobile-visit-20.jpg) | — | [17787 px](parity/v2/pins/mobile-lokasi-20.jpg) |
| 22% | [17805 px](parity/reference/pins/mobile-visit-22.jpg) | — | [17805 px](parity/v2/pins/mobile-lokasi-22.jpg) |
| 24% | [17824 px](parity/reference/pins/mobile-visit-24.jpg) | — | [17824 px](parity/v2/pins/mobile-lokasi-24.jpg) |
| 26% | [17842 px](parity/reference/pins/mobile-visit-26.jpg) | — | [17842 px](parity/v2/pins/mobile-lokasi-26.jpg) |
| 28% | [17861 px](parity/reference/pins/mobile-visit-28.jpg) | — | [17861 px](parity/v2/pins/mobile-lokasi-28.jpg) |
| 30% | [17879 px](parity/reference/pins/mobile-visit-30.jpg) | — | [17879 px](parity/v2/pins/mobile-lokasi-30.jpg) |
| 32% | [17898 px](parity/reference/pins/mobile-visit-32.jpg) | — | [17898 px](parity/v2/pins/mobile-lokasi-32.jpg) |
| 34% | [17917 px](parity/reference/pins/mobile-visit-34.jpg) | — | [17917 px](parity/v2/pins/mobile-lokasi-34.jpg) |
| 36% | [17935 px](parity/reference/pins/mobile-visit-36.jpg) | — | [17935 px](parity/v2/pins/mobile-lokasi-36.jpg) |
| 38% | [17954 px](parity/reference/pins/mobile-visit-38.jpg) | — | [17954 px](parity/v2/pins/mobile-lokasi-38.jpg) |
| 40% | [17972 px](parity/reference/pins/mobile-visit-40.jpg) | — | [17972 px](parity/v2/pins/mobile-lokasi-40.jpg) |
| 42% | [17991 px](parity/reference/pins/mobile-visit-42.jpg) | — | [17991 px](parity/v2/pins/mobile-lokasi-42.jpg) |
| 44% | [18009 px](parity/reference/pins/mobile-visit-44.jpg) | — | [18009 px](parity/v2/pins/mobile-lokasi-44.jpg) |
| 46% | [18028 px](parity/reference/pins/mobile-visit-46.jpg) | — | [18028 px](parity/v2/pins/mobile-lokasi-46.jpg) |
| 48% | [18046 px](parity/reference/pins/mobile-visit-48.jpg) | — | [18046 px](parity/v2/pins/mobile-lokasi-48.jpg) |
| 50% | [18065 px](parity/reference/pins/mobile-visit-50.jpg) | — | [18065 px](parity/v2/pins/mobile-lokasi-50.jpg) |
| 52% | [18084 px](parity/reference/pins/mobile-visit-52.jpg) | — | [18084 px](parity/v2/pins/mobile-lokasi-52.jpg) |
| 54% | [18102 px](parity/reference/pins/mobile-visit-54.jpg) | — | [18102 px](parity/v2/pins/mobile-lokasi-54.jpg) |
| 56% | [18121 px](parity/reference/pins/mobile-visit-56.jpg) | — | [18121 px](parity/v2/pins/mobile-lokasi-56.jpg) |
| 58% | [18139 px](parity/reference/pins/mobile-visit-58.jpg) | — | [18139 px](parity/v2/pins/mobile-lokasi-58.jpg) |
| 60% | [18158 px](parity/reference/pins/mobile-visit-60.jpg) | — | [18158 px](parity/v2/pins/mobile-lokasi-60.jpg) |
| 62% | [18176 px](parity/reference/pins/mobile-visit-62.jpg) | — | [18176 px](parity/v2/pins/mobile-lokasi-62.jpg) |
| 64% | [18195 px](parity/reference/pins/mobile-visit-64.jpg) | — | [18195 px](parity/v2/pins/mobile-lokasi-64.jpg) |
| 66% | [18213 px](parity/reference/pins/mobile-visit-66.jpg) | — | [18213 px](parity/v2/pins/mobile-lokasi-66.jpg) |
| 68% | [18232 px](parity/reference/pins/mobile-visit-68.jpg) | — | [18232 px](parity/v2/pins/mobile-lokasi-68.jpg) |
| 70% | [18251 px](parity/reference/pins/mobile-visit-70.jpg) | — | [18251 px](parity/v2/pins/mobile-lokasi-70.jpg) |
| 72% | [18269 px](parity/reference/pins/mobile-visit-72.jpg) | — | [18269 px](parity/v2/pins/mobile-lokasi-72.jpg) |
| 74% | [18288 px](parity/reference/pins/mobile-visit-74.jpg) | — | [18288 px](parity/v2/pins/mobile-lokasi-74.jpg) |
| 76% | [18306 px](parity/reference/pins/mobile-visit-76.jpg) | — | [18306 px](parity/v2/pins/mobile-lokasi-76.jpg) |
| 78% | [18325 px](parity/reference/pins/mobile-visit-78.jpg) | — | [18325 px](parity/v2/pins/mobile-lokasi-78.jpg) |
| 80% | [18343 px](parity/reference/pins/mobile-visit-80.jpg) | — | [18343 px](parity/v2/pins/mobile-lokasi-80.jpg) |
| 82% | [18362 px](parity/reference/pins/mobile-visit-82.jpg) | — | [18362 px](parity/v2/pins/mobile-lokasi-82.jpg) |
| 84% | [18381 px](parity/reference/pins/mobile-visit-84.jpg) | — | [18381 px](parity/v2/pins/mobile-lokasi-84.jpg) |
| 86% | [18399 px](parity/reference/pins/mobile-visit-86.jpg) | — | [18399 px](parity/v2/pins/mobile-lokasi-86.jpg) |
| 88% | [18418 px](parity/reference/pins/mobile-visit-88.jpg) | — | [18418 px](parity/v2/pins/mobile-lokasi-88.jpg) |
| 90% | [18436 px](parity/reference/pins/mobile-visit-90.jpg) | — | [18436 px](parity/v2/pins/mobile-lokasi-90.jpg) |
| 92% | [18455 px](parity/reference/pins/mobile-visit-92.jpg) | — | [18455 px](parity/v2/pins/mobile-lokasi-92.jpg) |
| 94% | [18473 px](parity/reference/pins/mobile-visit-94.jpg) | — | [18473 px](parity/v2/pins/mobile-lokasi-94.jpg) |
| 96% | [18492 px](parity/reference/pins/mobile-visit-96.jpg) | — | [18492 px](parity/v2/pins/mobile-lokasi-96.jpg) |
| 98% | [18510 px](parity/reference/pins/mobile-visit-98.jpg) | — | [18510 px](parity/v2/pins/mobile-lokasi-98.jpg) |
| 100% | [18529 px](parity/reference/pins/mobile-visit-100.jpg) | — | [18529 px](parity/v2/pins/mobile-lokasi-100.jpg) |

</details>

## Reading the differences

| Scene | Before | Revision and remaining variation |
| --- | --- | --- |
| Navigation | Full-width bar with left logo throughout | Centered mark over the hero, then 810 px maximum floating kraft bar after 80 px. Gutters scale from 20 px to 2.22vw. Narrow screens use a menu button. BARA retains four anchor links and an order count. |
| Selection | Fully visible pizza on cream, lower counter and separate menu | Lower crop on a colored field, four arc selectors, side controls and bottom pill. Header, title and CTA positions are tabulated above. Fraunces needs more horizontal space for Indonesian names. Props sit outside the composition on phones. |
| Menu | Independent list, pointer-following image | Shared 170svh pin. Paper fades in at 15–65%, grid rises at 25–94%, pizza moves to the measured plate through 78%. Four equal columns with 3vw gaps and 6vw gutters become two with 2vw gaps on mobile. BARA keeps quick add and detail links. |
| Method | 700svh of travel with a left rail | 1000svh with a horizontal rail, 66/32 heading and caption split, 2.2svh rail gap and centered preparation area. The phone keeps a number strip above the board for direct input. The phone paddle preserves a gap below the additional number strip. |
| Packing | Red split with a short title | 420svh. Box at left, text and live cart at right in a third of the frame. Stack on phones. BARA keeps a moving band and a drawer action. |
| Pantry | Illustrated Bali with a single list | Natural height with a central map and two wings of four. Two columns below on phones, visible location card and focusable pins. The island, connections and ingredient spacing differ with geography. |
| Visit | Ordinary visit section and a one-time fold | 110svh travel. Visit information fades as the kraft lid opens from its bottom edge. BARA prints its own mark and navigation on the inside. |

## Interaction and timing

| Interaction | Preview observation | BARA |
| --- | --- | --- |
| Swap | Roughly 310 ms title, 420 ms controls, 600 ms thumbnails, 1.1 s pizza. Faster text on touch. | Shared trigger on click, swipe or arrows. 460 ms roll, 600 ms tones and thumbnails, 1.08 s pizza. Ease-out (0.22, 1, 0.36, 1). Quick reversals start immediately. |
| Add and drawer | Dim backdrop and right sheet, near full width on touch. A distinct flight path was not measurable. | 680 ms curved thumbnail with (0.65, 0, 0.35, 1) then a trapped dialog, Escape and restored focus. The item commits immediately. |
| Plate and pin | No distinct following image observed. 150–250 ms feedback on ingredient controls, no separate mobile map pin. | Plate turns on hover and focus, spring follows the mouse. Paired map and list select in both directions on hover, tap and focus. 200–250 ms marker feedback. |
| Steps | Sampled boundaries in the timing study. Progress reverses continuously. | Same thresholds at 0, 13.5, 22, 29.3, 37.3, 45.3, 53.3 and 73.1%. Cheese drops every 0.64%, basil every 0.9%. Four cuts start at 74.7% at 4.9% intervals. Reverses on the same path. |
| Box | Pizza over tray near 16%, seated at 30%, closing around 48%. | Drop at 1–32%, hinge at 31–51%, seal and impact at 55–65%, hold through release. The band speeds up with absolute scroll velocity. No exact preview velocity coefficient established. |
| Lid | Reversible 1.1 viewport hold with short ease-in-out details. | 8–85% hinge controlled by distance, then a readable hold. Static footer and manual cooking steps under reduced motion. |

The measurements describe visible behavior. Easing and timing in the preview are estimates where a transition could only be sampled. Product names, map geometry, brand artwork and order controls remain specific to BARA.
