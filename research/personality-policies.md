# Personality policies in the Harper game

Each simulated quarter deals one of each student profile and one of each faculty profile. Within-role assignment is shuffled by seed, independently of outcome draws. Seat names identify classroom roles. Profiles are fictional and their weights are experiment parameters.

| Profile | Favored moves and relative weights |
|---|---|
| Career seeker | Recruit 5, Network 3, Study 2 |
| Peer organizer | Mentor 5, Help proposal 5, Network 2, Party 2 |
| Investigator | Write paper 5, Run pilot 4 |
| Educator | Teach 5, Mentor 4, Guest lecture 2 |

Other available moves have weight 1. Multiply recovery weight by 4 at zero energy, recruiting by 3 during that student's interview week, and proposal help by 0.25 if a student already committed help. Normalize over available moves and sample with the seat's weekly decision draw. The same common draws drive the uniform and context-only controls. The rules operate on observable state. They use no future outcomes.

Run `node tools/profile-sweep.cjs` for 1,024 matched seeds per condition. Compare personality with context alone to isolate the effect of the four preference profiles together. Changing any one weight can shift a later player's opportunities. To estimate individual effects, vary one seat's assigned profile while holding the other three fixed.

## Workshop connections

[Homo Silicus](https://arxiv.org/abs/2301.07543) motivates varying assigned preferences under common endowments and information. [Cooperate or Collapse](https://arxiv.org/abs/2404.16698) motivates tracking shared outcomes alongside private choices. [Simulator collapse](https://arxiv.org/abs/2608.12253) motivates checking sensitivity to the population of policies. These papers study language models. Our first implementation is an inspectable categorical sampler, and all weights above are design assumptions.

The [group identity](https://arxiv.org/abs/2503.02016) and [implicit bias](https://arxiv.org/abs/2410.02584) papers suggest a later controlled test of how identifying a peer changes mentoring. The [human memory](https://arxiv.org/abs/2605.25680) paper suggests a separate experiment varying which past actions a seat recalls. Keeping both mechanisms separate makes the first personality comparison easier to interpret.
