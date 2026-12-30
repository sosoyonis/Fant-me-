import { Nav } from "@/components/landing/nav";
import { Pricing } from "@/components/landing/pricing";
import { Assistant, DashboardPreview, Faq, Final, Footer, Hero, How, IdeaPreview, Opportunity, Proof, Tools, Versus } from "@/components/landing/sections";
import { DemoBar } from "@/components/ui";

export default function Home() {
  return <><DemoBar /><Nav /><main><Hero /><Opportunity /><How /><Tools /><IdeaPreview /><Assistant /><DashboardPreview /><Proof /><Versus /><Pricing /><Faq /><Final /></main><Footer /></>;
}
