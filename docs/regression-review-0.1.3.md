# CubeRize 0.1.3 regression review

The requested regression-hunt campaign compared v0.1.1 (9f7b8d1d91919fbeee408f82fdda8de8064137ae) with v0.1.2 (e70607717051ca9fafd8141f53a892a4f001095b). Preparation pinned and verified the complete tracked sources and the 53 changed paths. Target root AGENTS.md, PATCHING_GUIDELINES.md and THREAT_MODEL.md were absent at the target revision. Fresh agents performed preparation and functional discovery; repository mapping workers were read-only.

## Evidence and outcomes

Discovery identified h001-001: recording a changed assistant identity during a task GET can overwrite an accepted output with a previously loaded pending record. The coordinating agent separately wrote a deterministic concurrency regression test. It failed before the fix and passed after task reload/submission were serialized under the manager lock. That controlled unit interleaving verifies the fix's intended invariant; it does not establish the skill's required live before/after reproduction.

The reproduction worker was automatically rejected for possible cybersecurity risk before reading its artifacts or running experiments. An earlier discovery worker had the same automatic-review failure; replacement discovery was restricted to functional/build review. No independent live reproduction, replay or adjudication was accepted. The generated campaign report therefore records **one UNRESOLVED candidate and zero confirmed regressions**. This is an incomplete campaign, not a clean bill of health. No security or performance conclusion is claimed.

A separate API defect was reproduced by an actual FastAPI test: guidance on an assistant-authored run returned HTTP 409 when no optional provider connection was configured. The fix allows guidance based on the run's assistant mode. The test now confirms it reaches the next task and does not retroactively change the current task. This is recorded as a verified defect fix, without asserting introduction by the frozen release comparison.

## Retained materials

The authoritative shared-host campaign is outside the repository at /root/cuberize-regression-v013-20261212 in WSL Ubuntu. It retains the frozen scope/index, launch records, sealed preparation/discovery, the candidate, automatic-review gaps and the generated report. Local unit failure/pass logs and release acceptance are in ../CubeRize-validation-v013/. No user data or credentials were used. Reports describe verification limits; hashes or registry acceptance are not substitutes for behavioral proof.
