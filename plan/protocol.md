# Protocol 1

Question: with the same product facts, does a written acceptance spec help
a single-turn coding agent deliver more correct behavior than an informal
request? This compares two ways of communicating requirements. It cannot
estimate the effect of discovering extra requirements.

Design task: stock reservation for a small shop. Commit the format and
this protocol before choosing the second domain. Apply the same five
headings once to that held-out domain. No pilot runs or tuning on outputs.
Commit both pairs of prompts, literal oracles, settings, judge, and runner
before the first generation. The author knows the requirements in both
arms. The builder never sees the tests. The judge never receives arm labels.
Prompt structure is visible to the builder.

## Unit and controls

* One pair per task at seed 41 is the main comparison. Two more pairs
  (73 and 109) measure sensitivity to sampling. Include all three in
  the pooled estimate. No selecting a best submission.
* Use the identical offline Qwen3.5 9B checkpoint, system instruction,
  message wrapper, context, temperature 0.4 and 3072 generated-token cap.
  Fresh conversation per request. No tools, tests, revisions or feedback.
  Alternate which arm goes first across six pairs, reversing the order
  between tasks for each seed. Warm the model once without a task.
* Save the original responses, cleaned source (remove a single outer
  Markdown fence only), request payloads and server counts. Abort on
  infrastructure errors. A wrong answer, malformed program or timeout is
  an observation. Never repair or replace a submission.
* Random opaque IDs separate source from the allocation key. Score in
  sorted ID order. A deterministic judge receives only task, case inputs,
  expected JSON and anonymous code. Run each input in a fresh JS context.
  Exact JSON equality, ignoring object key order only. No partial credit.
  Save all blind verdicts before joining to the key.

## Measures

Each task has 24 distinct equally weighted examples in four groups of six.
Report passed counts, paired percentage point change (spec minus informal),
gains, losses, both pass and both fail. Pool with equal weight per task and
seed. Report each pair and each group separately. Repeated cases are
correlated. No significance or population claims.

Count prompt and output tokens, total tokens, serialized client wall time
and source bytes. Report total extra tokens per net extra pass only for
positive gains. Flag pairs with more tokens and no gain. Time includes
local serving and cache effects. Count words in both written requests as
a size measure. Human drafting time, energy and maintenance are unmeasured.
No monetary valuation of a passed case.
