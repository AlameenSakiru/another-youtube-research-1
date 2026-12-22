# Fast history, no presenter: winners and losers (read 22 Dec 2026)

Data: `data/c_fast_history.csv`. "1,000" means subscribers only; watch hours are not public. "100k views" uses all-time views from each channel's About page.

## Counts (NEW channels)
| Group | Channels | 1,000+ subs | 800+ subs | 100k+ views |
|---|---|---|---|---|
| All | 47 | 18 | 18 | 16 |
| entire-history | 33 | 11 | 11 | 6 |
| real-reason | 8 | 2 | 2 | 5 |
| life-inside | 6 | 5 | 5 | 5 |
| Late arrivals (35 days) | 11 | 4 | 4 | 4 |
| late entire-history | 6 | 2 | 2 | 0 |
| late real-reason | 4 | 1 | 1 | 3 |
| late life-inside | 1 | 1 | 1 | 1 |

- Without the seven channels named in the task: 40 channels, 11 with 1,000+, 9 with 100k+.
- Five "1,000+" channels look anomalous: Rizz Historian (4,900 subs, 7,188 views), riseandcrash1 (3,990, 299), ThisIsYouNow (2,720, 307), TrendReactIndia1M (1,740, 70,237, mixed channel), brandsfromzero (1,540, 2,856). I don't know why. With both 1,000+ subs and 100k+ views there are 13 of 47.
- Two of the late 1,000+ are anomalous; the other two are GyroHistory (2,280) and IronHullCrews (1,080).
- "Late" means joined on or after 17 Nov, or all uploads visible and the oldest at most 28 days old. YouTube's "1 month ago" covers 30–59 days, so a few borderline channels are not counted.

## Winners against losers
**Copying a hit title failed.** CEOzoned's "The ENTIRE History of Coca-Cola in 11 Minutes" has 2.1M views. I found 11 other new channels with a Coca-Cola history, several with the identical title. None had more than 108 views on it.

**Same wording, same length, no result.** Losers use "The ENTIRE History of X in N Minutes" at 9–22 minutes, like CEOzoned. Title and length do not separate them. What differs, as far as I can see:
- **Arriving early with a new set of subjects.** CEOzoned (joined 30 Sep, companies), ArchiveInMinutes (30 Sep, spy agencies) and livedinside (1 Oct, inside vehicles).
- **Longer videos in a different lane.** ziro (36–59 min, countries), NOWiNo (47–52 min), thecasenumber1 (Russian, 21–31 min).

**Upload count does not decide it.** pastinminuteyt: 65 videos, 1 sub. half_baked_history: 67, 15 subs. CEOzoned: 16, 48,700.

**First video.** Early visible uploads of winners already hit: livedinside's B-17 (303k) and Hindenburg (548k), Epopik's "How Did Roman Soldiers Survive the COLD?" (508k). For channels with over 30 videos the first upload is not visible.

**real-reason is where late entrants still got views.** TheFoundingMap: "Texas Was a Country for 9 Years — So Why Did It Give It Up?" (98k). BronzeQuill: "Why Hitler Never Invaded Switzerland" (81k). HistoryAtlas: "The Real Reason The US Never Conquered Canada" (56k, 4 uploads). Views arrived, but subscribers stayed at 236–368. The pattern is close to OkeanosHistory (936k top, 11,200 subs).

**life-inside has the best ratio, on a thin sample.** 5 of 6 passed 1,000. IronHullCrews copied livedinside's format about seven weeks later and has 874k views but 1,080 subs. Search ranking probably hid small failures here.

## Winners' typical length
- entire-history: CEOzoned 9–18 min, ArchiveInMinutes mostly 16–23, ziro 36–59.
- real-reason: OkeanosHistory 26–31; HistoryAtlas 43–50; PriceoftheMap about 10.
- life-inside: livedinside 19–28, IronHull 17–21, Rome Unscrolled 16–32, Epopik mostly 9–20.

## Topics
**Took off:** big brands and tech (Coca-Cola, NVIDIA 1.5M, Warren Buffett 939k); WW2 vehicles (T-34 1.3M, Tiger 766k); Roman soldiers; "why did country X never take Y" borders; spy agencies and Third Reich (ArchiveInMinutes, thecasenumber1).

**Look used up:** Coca-Cola, McDonald's, Tesla and Nvidia "entire history"; KGB and Mossad in 10–16 minutes; Roman winter survival (many small or old channels). Tiger, B-17 and T-34 interiors are now shared by several channels.

## Ad approval risks
- **Templated or near-identical videos.** YouTube's "inauthentic content" rule covers mass-produced, template-based uploads; it clarified this in July 2026 ([TechCrunch](https://techcrunch.com/2026/07/20/youtube-clarifies-policies-around-ai-slop-and-upsetting-videos/), [Tubefilter](https://www.tubefilter.com/2026/07/13/youtube-inauthentic-content-monetization-policy-update/)). Daily same-format channels are exposed. This is my inference.
- **War, atrocity, gangs.** Graphic injury or death footage can mean limited ads ([ad guidelines](https://support.google.com/youtube/answer/6162278?hl=en); see also the [criminal organizations policy](https://support.google.com/youtube/answer/9229472?hl=en)). I read search summaries only; support.google.com is not reachable from here.
- **Reused or AI footage:** unknown; I watched no videos.

## Limits
- Found through WebSearch (26 searches, more than the 20 asked; 4 in FR, ES, PT, DE). It favours ranked videos, so failures are undercounted. The non-English searches mostly returned English videos (only 3 non-English channels, from any search).
- Video pages were mapped to channels with YouTube's public oEmbed endpoint; some returned errors and were skipped.
- Excluded because age could not be verified (older account or hidden uploads): InsideTheSteels (13,800 subs, likely winner), DerPanzerGrenadierEN (2,490), もしも (155), InsideTheLegion (127), SecretsInMinutes (35), TheyBuiltEmpires (7). Excluded as mostly off-format: TimeUntoldTV, FAMEandEMPIRE, CEOstoriesforyou, SevenHistory, Civilized World, DentrodelAcero7. Most are small, so the success rate is if anything optimistic.
- Older rivals: anikihistory (112,000), MarketsofthePast (128,000), HistoriaMilitarHM (1.2M), WorldsBeforeUs (52,200), MedievalSisters (21,300), HistoryReconstructed (4,880).
- During two commands the proxy reported a refused connection to www.google.com, which can be a YouTube robot check. Every channel read returned data and I could not tell which process caused it.
