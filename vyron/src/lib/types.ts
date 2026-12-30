export type Answers = {
  revenue: number;
  delay: "30j" | "3m" | "6m" | "12m" | "long";
  views: number;
  followers: number;
  level: "zero" | "debut" | "actif" | "audience";
  time: "15" | "30" | "60" | "120" | "121";
  gear: "phone" | "pc" | "console" | "multi";
  style: "clips" | "gameplay" | "drole" | "theories" | "histoires" | "cinematiques" | "actus" | "comparaisons" | "challenges" | "multi";
  money: "tiktok" | "partenariats" | "affiliation" | "marque" | "multi";
  why: "compte" | "activite" | "communaute" | "pro";
};

export type IdeaCategory =
  | "cinematique" | "gameplay" | "drole" | "theorie" | "secret" | "challenge" | "comparaison" | "histoire"
  | "scenario" | "short" | "serie" | "educatif" | "actualite" | "communaute" | "classement";
export type Goal = "vues" | "abonnes" | "commentaires" | "partages" | "retention" | "communaute";
export type Difficulty = 1 | 2 | 3;

export type Idea = {
  id: string;
  category: IdeaCategory;
  title: string;
  concept: string;
  hook: string;
  steps: string[];
  editing: string;
  overlay: string;
  caption: string;
  duration: number;
  difficulty: Difficulty;
  goal: Goal;
  hashtags: string[];
  source: "catalogue" | "ia";
};

export type Scene = { time: string; visual: string; voice: string; onScreen: string };
export type ScriptContent = {
  title: string;
  hook: string;
  voiceover: string;
  scenes: Scene[];
  editing: string[];
  caption: string;
  hashtags: string[];
};
export type ScriptParams = { type: string; duration: number; tone: string; style: string; goal: string; hookType: string };
export type Script = { id: string; ideaId: string | null; params: ScriptParams; content: ScriptContent; source: "ia" | "modele"; createdAt: string; updatedAt: string };

export type Post = {
  id: string;
  title: string;
  date: string; // AAAA-MM-JJ
  time: string; // HH:MM
  category: IdeaCategory;
  scriptId: string | null;
  notes: string;
  published: boolean;
  views: number | null;
  likes: number | null;
  comments: number | null;
  shares: number | null;
  followers: number | null;
};

export type Completion = { id: string; day: number; checked: number[]; completedAt: string | null };
export type XpEvent = { id: string; amount: number; label: string; createdAt: string };
export type ChatMessage = { id: string; role: "user" | "assistant"; content: string; source: "ia" | "modele" | null; createdAt: string };
export type Favorite = { id: string; createdAt: string };

export type PlanId = "monthly" | "quarterly" | "yearly";
export type Subscription = { plan: PlanId; status: "simulated" | "active" | "canceled"; provider: "simulation" | "stripe"; startedAt: string; endsAt: string };
export type Profile = { id: string; email: string; name: string; answers: Answers | null; createdAt: string };

export type UserData = {
  profile: Profile;
  subscription: Subscription | null;
  favorites: Favorite[];
  ideas: Idea[];
  scripts: Script[];
  posts: Post[];
  completions: Completion[];
  xp: XpEvent[];
  messages: ChatMessage[];
};
export type Collection = "favorites" | "ideas" | "scripts" | "posts" | "completions" | "xp" | "messages";
