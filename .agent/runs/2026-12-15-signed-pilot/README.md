# Signed interface releases · December 15, 2026

Three functional upgrades shipped out of 100 games. The reference registry still contains 100 games. Physical headset and independent production review remain open. Desktop Chrome ran the live website and rooftop, including offline reopen. The separate upgrade tests used the previous and candidate registry pointers in fresh browser profiles and deliberately returned a corrupt descriptor before retrying.

| Game | Version | Worker to bundle | Start to public pointer |
| --- | --- | --- | --- |
| [switchyard](NXA-000017.json) | 0.2.2 | 144 s | 1295 s |
| [orbit-swap](NXA-000099.json) | 0.1.3 | 73 s | 1273 s |
| [cloud-pockets](NXA-000100.json) | 0.1.3 | 83 s | 1250 s |

The three workers ran concurrently. Durations use approximate alignment starts and local file timestamps. Publication includes a shared platform rollout and time between chat turns. The separate standalone cabinet compatibility deployment completed afterward. These measurements do not predict future update times.

## Next release

Use the [signed update procedure](../../plugins/nexus-arcade-kit/references/signed-release.md). The pinned hosts accept reviewed, signed arcade-interface-v1 updates without an engine or host change. Keep the release key outside the repository. Use an approved release machine, sign after review, verify, then publish immutable payload, registry and pointer revisions in Games. This does not add new engine capabilities or replace the configured-scene and reviewed offline-session policies.

The old public registry was 02cb171aa519109b8ffc18c45ffc6751ba0ed529. The new one is 0dc2e24ad0df355dba95db594969febcbb2b6862. All three game records use the same host pins. Each Spine records the media digest without exposing private bank links. The release verifier checks signed descriptors as well as file hashes. Unsigned historical interfaces still require a matching legacy grant.
