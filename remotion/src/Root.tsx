// Compositions. New shorts: copy src/videos/bridge/ to src/videos/<name>/, then register it here next to BridgeShort.
import React from "react";
import { Composition } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/bridge/Bridge";
import { MolassesShort, MOLASSES_FRAMES } from "./videos/molasses/Molasses";
import { OkeneShort, OKENE_FRAMES } from "./videos/okene/Okene";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="BridgeShort" component={BridgeShort} durationInFrames={BRIDGE_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="MolassesShort" component={MolassesShort} durationInFrames={MOLASSES_FRAMES} fps={30} width={1080} height={1920} />
    <Composition id="OkeneShort" component={OkeneShort} durationInFrames={OKENE_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
