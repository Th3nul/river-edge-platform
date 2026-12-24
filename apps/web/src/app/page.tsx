import {
  StayFooter,
  StayInformation,
} from "@/components/home/stay-information";
import { Hero } from "@/components/home/hero";
import { RoomIntroduction } from "@/components/home/room-introduction";
import { site } from "@/config/site";

export const metadata = site.homeMetadata;

export default function Home() {
  return (
    <>
      <main id="top" className="re-home flex-1">
        <Hero />
        <RoomIntroduction />
        <StayInformation />
      </main>
      <StayFooter />
    </>
  );
}
