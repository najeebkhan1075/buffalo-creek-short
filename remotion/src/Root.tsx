import React from "react";
import { Composition } from "remotion";
import { BuffaloCreekShort, BUFFALO_FRAMES } from "./videos/buffalo/Bridge";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="BuffaloCreekShort" component={BuffaloCreekShort} durationInFrames={BUFFALO_FRAMES} fps={30} width={1080} height={1920} />
  </>
);
