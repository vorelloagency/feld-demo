import { DayScene } from "./_components/day/DayScene";
import { Lineup } from "./_components/lineup/Lineup";
import { ObjectScene } from "./_components/object/ObjectScene";

export default function HomePage() {
  return (
    <>
      <DayScene />
      <ObjectScene />
      <Lineup />
    </>
  );
}
