# Scoring

Each server starts at 100 points. Issues subtract points by severity:

| Severity | Penalty |
| --- | ---: |
| low | 3 |
| medium | 8 |
| high | 16 |
| critical | 28 |

Grades:

| Grade | Score |
| --- | ---: |
| A | 90-100 |
| B | 80-89 |
| C | 70-79 |
| D | 60-69 |
| F | 0-59 |

The summary score is the rounded average across all scanned servers. `--fail-below` compares the summary grade against the configured threshold.
