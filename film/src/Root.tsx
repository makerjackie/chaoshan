import React from 'react'
import { Composition } from 'remotion'
import { Film, TOTAL } from './Film'
import { Cover } from './Cover'
import { Vertical } from './Vertical'
import { PURE_TOTAL, PureFilm } from './Pure'
import { PureVertical } from './PureVertical'
import { PureCover } from './PureCover'

export const Root: React.FC = () => (
  <>
    <Composition id="Promo" component={Film} durationInFrames={TOTAL} fps={30} width={3840} height={2160} />
    <Composition id="Vertical" component={Vertical} durationInFrames={TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="Pure" component={PureFilm} durationInFrames={PURE_TOTAL} fps={30} width={3840} height={2160} />
    <Composition id="PureVertical" component={PureVertical} durationInFrames={PURE_TOTAL} fps={30} width={1080} height={1920} />
    <Composition id="PureCover" component={PureCover} durationInFrames={1} fps={30} width={3840} height={2160} />
    <Composition id="PureCover916" component={PureCover} durationInFrames={1} fps={30} width={1080} height={1920} defaultProps={{ tall: true, k: 0.95 }} />
    <Composition id="PureCover34" component={PureCover} durationInFrames={1} fps={30} width={1440} height={1920} defaultProps={{ tall: true }} />
    <Composition id="Cover" component={Cover} durationInFrames={1} fps={30} width={3840} height={2160} />
    <Composition id="Cover916" component={Cover} durationInFrames={1} fps={30} width={1080} height={1920} defaultProps={{ tall: true, k: 0.95 }} />
    <Composition id="Cover34" component={Cover} durationInFrames={1} fps={30} width={1440} height={1920} defaultProps={{ tall: true }} />
  </>
)
