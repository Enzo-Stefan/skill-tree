export const THEORY_TREE = "football";

export const THEORY_LEVELS = ["beginner", "intermediate", "advanced", "expert"] as const;
export const THEORY_POSITIONS = ["any", "GK", "DEF", "MID", "FWD"] as const;
export const THEORY_TIERS = ["best", "good", "creative", "miss"] as const;

export type TheoryLevel = (typeof THEORY_LEVELS)[number];
export type TheoryPosition = (typeof THEORY_POSITIONS)[number];
export type TheoryTier = (typeof THEORY_TIERS)[number];

export interface TheoryOption {
  id: string;
  text: string;
  tier: TheoryTier;
  why: string;
}

export interface TheoryQuestion {
  id: string;
  level: TheoryLevel;
  position: TheoryPosition;
  scenario: string;
  options: TheoryOption[];
  concept: string;
}

export const THEORY_QUESTIONS: TheoryQuestion[] = [
  {
    id: "b-scan-first-touch",
    level: "beginner",
    position: "any",
    scenario: "A teammate is about to pass you the ball in midfield. An opponent is a few steps behind you and nobody is close in front. What do you do before the ball arrives?",
    options: [
      {
        id: "a",
        text: "Glance over your shoulder to see where the opponent is, then choose your first touch.",
        tier: "best",
        why: "Knowing where the pressure is before the ball arrives lets you pick a first touch that protects the ball and keeps play moving.",
      },
      {
        id: "b",
        text: "Take a quick step toward the ball to meet it before the opponent can step in.",
        tier: "creative",
        why: "Meeting the ball gets you there first and works well when the opponent is a few steps behind and no second opponent is close in front. It is riskier if you cannot see where the opponent is.",
      },
      {
        id: "c",
        text: "Stand still and keep your eyes on the ball until it reaches you.",
        tier: "good",
        why: "You will probably control the ball, but you only find out about the opponent when they are already on you, so you have less time to decide.",
      },
      {
        id: "d",
        text: "Run away from the ball to get more space from the opponent.",
        tier: "miss",
        why: "Moving away makes the pass longer and harder for your teammate, and it gives the opponent a better chance to reach the ball first.",
      },
    ],
    concept: "Look before the ball arrives, so your first touch is a decision and not a reaction.",
  },
  {
    id: "b-safe-near-goal",
    level: "beginner",
    position: "any",
    scenario: "Your team leads 1-0 near the end of a match. You have the ball close to your own goal and an opponent is running at you to press.",
    options: [
      {
        id: "a",
        text: "Pass to a free teammate on the side, away from the pressure.",
        tier: "best",
        why: "A simple pass keeps the ball and moves the pressure away from your goal. Losing the ball in this area is the most expensive place to lose it.",
      },
      {
        id: "b",
        text: "Kick the ball as far up the pitch as you can.",
        tier: "good",
        why: "It takes the ball away from your goal, but the opponent often wins it back quickly, so you give up possession without a plan.",
      },
      {
        id: "c",
        text: "Dribble past the opponent in front of your own goal.",
        tier: "miss",
        why: "If you lose the ball here, the opponent is already close to your goal. The gain is small and the risk is big when you are ahead.",
      },
    ],
    concept: "Near your own goal, the simple and safe choice is usually the right one.",
  },
  {
    id: "b-delay-one-v-one",
    level: "beginner",
    position: "any",
    scenario: "The opponent wins the ball and an attacker runs at you with the ball. You are the closest defender and your teammates are still running back.",
    options: [
      {
        id: "a",
        text: "Stay between the attacker and your goal, slow down at a safe distance and stay on your feet until help arrives.",
        tier: "best",
        why: "Delaying the attacker gives your teammates time to get back. Staying on your feet means you can still react if the attacker changes direction.",
      },
      {
        id: "b",
        text: "Back off toward your goal and let the attacker keep coming.",
        tier: "good",
        why: "It buys a little time, but the further you back off, the more room the attacker has to run and to shoot.",
      },
      {
        id: "c",
        text: "Slide in for a tackle straight away.",
        tier: "miss",
        why: "If you miss, you are on the ground and out of the play, and the attacker goes past you with only your goalkeeper left to stop them.",
      },
    ],
    concept: "When your team is outnumbered, delay first and tackle when you can win the ball safely.",
  },
  {
    id: "i-three-v-two",
    level: "intermediate",
    position: "any",
    scenario: "Your team wins the ball and counter-attacks. You have the ball in the middle, a teammate runs on each side of you, and 2 defenders are back to stop you.",
    options: [
      {
        id: "a",
        text: "Run at the nearer defender with the ball, then pass to the free runner on the other side when the defender has to commit.",
        tier: "best",
        why: "Running at one defender holds them in place. When they step toward you, the runner behind them is free and the other defender cannot cover both.",
      },
      {
        id: "b",
        text: "Play a quick one-two with the runner on the side of the nearer defender.",
        tier: "creative",
        why: "A one-two can beat a defender who is close to you if the runner has room to receive and give the ball back. It works less well if the defenders stay compact and cover the space behind.",
      },
      {
        id: "c",
        text: "Pass to one runner as soon as you win the ball.",
        tier: "good",
        why: "It keeps the speed of the counter, but passing too early lets the defenders get organised and mark the runner before you have pulled anyone out of position.",
      },
      {
        id: "d",
        text: "Keep dribbling alone and ignore both runners.",
        tier: "miss",
        why: "You turn a 3 against 2 into a 1 against 2, and the defenders no longer have to worry about the players beside you.",
      },
    ],
    concept: "With an extra attacker, make a defender commit before you pass.",
  },
  {
    id: "i-counter-press",
    level: "intermediate",
    position: "any",
    scenario: "Your team loses the ball in the opponent's half. Several of your teammates are close to you, and the opponent who won the ball is surrounded by your players.",
    options: [
      {
        id: "a",
        text: "Press the ball at once with the nearest players while others cut off the passing options.",
        tier: "best",
        why: "Right after a turnover the opponent is not yet organised. Winning the ball back quickly, when many of your players are close, is much easier than winning it later.",
      },
      {
        id: "b",
        text: "Drop back to your own half and set your shape.",
        tier: "good",
        why: "It is safe, but it gives the opponent time to look up and play forward, so you give up a chance to win the ball back close to their goal.",
      },
      {
        id: "c",
        text: "Stand still and see what the opponent does.",
        tier: "miss",
        why: "Waiting gives the opponent time and space to play a pass, and your teammates cannot press well if you are not part of it.",
      },
    ],
    concept: "The best moment to win the ball back is right after you lose it, when your players are close.",
  },
  {
    id: "i-switch-compact",
    level: "intermediate",
    position: "any",
    scenario: "Your team has the ball against an opponent that defends in a tight group in the middle of the pitch. Your winger on the far side is free and has space.",
    options: [
      {
        id: "a",
        text: "Switch the ball with a long, accurate pass to the free winger.",
        tier: "best",
        why: "A tight group cannot cover the whole width. A fast switch forces the defenders to move across, and the winger gets space before they arrive.",
      },
      {
        id: "b",
        text: "Keep passing short in the middle of the pitch.",
        tier: "good",
        why: "You keep the ball, but a tight group is built to defend exactly this space, so it is hard to break through.",
      },
      {
        id: "c",
        text: "Dribble into the crowded middle on your own.",
        tier: "miss",
        why: "Many defenders are close together there, so you are likely to lose the ball while a free teammate waits on the other side.",
      },
    ],
    concept: "Against a tight defence, use the width to pull it apart.",
  },
  {
    id: "a-protect-lead",
    level: "advanced",
    position: "any",
    scenario: "Your team leads 1-0 in a league match with 10 minutes left. You have the ball in midfield and the opponent is pushing many players forward to find a goal.",
    options: [
      {
        id: "a",
        text: "Keep the ball with safe passes and use the space the opponent leaves behind when they push forward.",
        tier: "best",
        why: "Holding the ball means the opponent cannot attack, and the more players they send forward, the more space opens up for a quick, safe pass or a counter.",
      },
      {
        id: "b",
        text: "Take the ball to the corner flag in the opponent's half and shield it there.",
        tier: "creative",
        why: "It uses up time far from your own goal. It works when you can protect the ball with your body and a teammate is close to support you. If you are alone and lose it, the opponent gets a quick counter.",
      },
      {
        id: "c",
        text: "Kick the ball long every time you get it.",
        tier: "good",
        why: "It relieves pressure for a moment, but the opponent usually gets the ball straight back and attacks again.",
      },
      {
        id: "d",
        text: "Shoot from 35 metres as soon as you can.",
        tier: "miss",
        why: "A shot from that far rarely scores and hands the ball back to a team that wants to attack, so it helps the opponent more than you.",
      },
    ],
    concept: "When you lead late, possession is the best defence.",
  },
  {
    id: "a-build-vs-press",
    level: "advanced",
    position: "any",
    scenario: "Your team builds from the back. The opponent presses high with 3 forwards, your goalkeeper has the ball, and both of your full-backs are wide and free.",
    options: [
      {
        id: "a",
        text: "Move the ball with quick short passes between the goalkeeper and the free full-backs until a forward is out of position.",
        tier: "best",
        why: "Three forwards cannot cover every pass. Quick passes make them run, and as soon as one is out of position there is a free player to receive the ball.",
      },
      {
        id: "b",
        text: "Have a midfielder drop between the centre-backs to add an extra passer.",
        tier: "creative",
        why: "An extra player at the back gives your team more passing options than the forwards can press. It works when that midfielder is calm under pressure, but it leaves less cover in midfield if the ball is lost.",
      },
      {
        id: "c",
        text: "Play a long ball toward your striker.",
        tier: "good",
        why: "It gets past the press, but the duel is close to 50-50 and you often give the ball back to the opponent.",
      },
      {
        id: "d",
        text: "Have a centre-back dribble forward into the 3 forwards.",
        tier: "miss",
        why: "A centre-back who loses the ball under pressure leaves the goal open, and the forwards are already close enough to win it.",
      },
    ],
    concept: "To beat a press, make the extra player and move the ball faster than they can run.",
  },
  {
    id: "a-third-man",
    level: "advanced",
    position: "any",
    scenario: "You have the ball in midfield. The teammate ahead of you has their back to goal and a tight marker. A third teammate is making a run into the space behind the defence and is onside.",
    options: [
      {
        id: "a",
        text: "Pass to the marked teammate so they lay the ball off first time into the path of the runner.",
        tier: "best",
        why: "The marked teammate pulls a defender in, and the lay-off finds the runner who has the space behind. This is called a third-man combination.",
      },
      {
        id: "b",
        text: "Play the ball over the top directly to the runner.",
        tier: "creative",
        why: "It skips the marked teammate and can work when the passing lane is clear and the runner is onside. It is harder to time, and the ball can go straight to the goalkeeper or the defence if the pass is too long.",
      },
      {
        id: "c",
        text: "Pass sideways to keep the ball.",
        tier: "good",
        why: "You keep possession, but you give up a chance to break the defence while the runner has space.",
      },
      {
        id: "d",
        text: "Dribble into the marked teammate's marker.",
        tier: "miss",
        why: "You run toward the defenders and away from the open space, so you are likely to lose the ball.",
      },
    ],
    concept: "A short pass to a teammate who is marked can free a runner who is not.",
  },
  {
    id: "e-deep-block",
    level: "expert",
    position: "any",
    scenario: "Your team is losing 0-1 in the 80th minute. The opponent has 10 players behind the ball and defends deep near its own area. You have the ball in midfield.",
    options: [
      {
        id: "a",
        text: "Move the ball quickly from side to side to stretch them, get several players into the box and wait patiently for a gap.",
        tier: "best",
        why: "A deep block cannot cover the full width, and quick passes make defenders move and lose their shape. Players arriving in the box give you the chance to score when a gap opens.",
      },
      {
        id: "b",
        text: "Shoot from the edge of the area when you have a clear shot.",
        tier: "creative",
        why: "Against a deep block the edge of the area is often open, and a shot can score or create a rebound. It works if the shot is not blocked every time and your players follow in for the rebound.",
      },
      {
        id: "c",
        text: "Put long balls into the box every time you win the ball.",
        tier: "good",
        why: "It gets the ball into the danger zone, but many defenders are there and they usually win the aerial balls, so chances are rare.",
      },
      {
        id: "d",
        text: "Pass backward and slow the game down.",
        tier: "miss",
        why: "You are losing, and with little time left, slowing the game down helps the team that is ahead.",
      },
    ],
    concept: "Against a deep block, be patient with the ball and fast in your passing.",
  },
  {
    id: "e-press-trap",
    level: "expert",
    position: "any",
    scenario: "Your team is pressing high. The opponent's centre-back has the ball, and the only safe pass is to the full-back near the touchline. You are the closest forward.",
    options: [
      {
        id: "a",
        text: "Curve your run to block the pass inside and show the player toward the touchline, then press together when the ball goes there.",
        tier: "best",
        why: "The touchline acts as an extra defender. Once the ball goes there, the full-back has fewer passing options and your teammates can press as a group.",
      },
      {
        id: "b",
        text: "Run straight at the centre-back as fast as you can.",
        tier: "good",
        why: "It puts pressure on the ball, but they can simply pass around you, and you have spent energy without closing any passing option.",
      },
      {
        id: "c",
        text: "Press alone while your teammates stay in their positions.",
        tier: "miss",
        why: "One player cannot win the ball alone. The opponent passes out of the press and your team has large gaps behind you.",
      },
    ],
    concept: "A good press has a plan: decide where the opponent should pass, then close that space together.",
  },
  {
    id: "e-extra-player",
    level: "expert",
    position: "any",
    scenario: "The score is 1-1 in the 55th minute and the opponent has just had a player sent off. Your team now plays 11 against 10.",
    options: [
      {
        id: "a",
        text: "Move the ball quickly and use the full width so the 10 defenders must keep moving and a free player appears.",
        tier: "best",
        why: "With a player more, you can always find a free teammate if the ball moves fast. The 10 players have to cover the whole pitch and soon lose their shape.",
      },
      {
        id: "b",
        text: "Go direct and play long balls, because you have more players.",
        tier: "good",
        why: "More players help in aerial duels, but long balls give the ball away more often and waste your advantage in numbers on the ground.",
      },
      {
        id: "c",
        text: "Slow the game down and stay in your usual positions.",
        tier: "miss",
        why: "Playing at the same pace gives the 10 players time to settle into a new shape, so your extra player is wasted.",
      },
    ],
    concept: "A player advantage is used with fast ball movement, not with extra effort.",
  },
];
