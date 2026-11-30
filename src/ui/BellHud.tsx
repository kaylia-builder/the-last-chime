/** @jsx ReactEcs.createElement */
import ReactEcs, { Label, UiEntity } from '@dcl/sdk/react-ecs'
import { useInteraction } from './interaction'

export interface State {
  musicLabel: string
  musicRequested: boolean
  score: string
  best: string
  resultScore: string
  scoreDetails: string
  feedback: string
  hurtColor: { r: number; g: number; b: number; a: number }
  healthColor: { r: number; g: number; b: number; a: number }
  veilColor: { r: number; g: number; b: number; a: number }
  clock: string
  status: string
  health: string
  sealText: string
  objective: string
  dialogue: string
  actionLabel: string
  showAction: boolean
  actionRequested: boolean
  result: string
  subResult: string
  showResult: boolean
  statusColor: { r: number; g: number; b: number; a: number }
}
export const state: State = {
  musicLabel: 'MUSIC: ON', musicRequested: false,
  score: 'SCORE  0', best: 'SESSION BEST  --', resultScore: '', scoreDetails: '', feedback: '',
  hurtColor: { r: 0.8, g: 0.22, b: 0.18, a: 0 }, healthColor: { r: 0.93, g: 0.67, b: 0.59, a: 1 }, veilColor: { r: 0.02, g: 0.015, b: 0.035, a: 0 },
  clock: '04:30', status: 'A FAIRY TALE AT THE END OF TIME', health: 'RESOLVE  4 / 4',
  sealText: 'CHAINS  0 / 3', objective: 'Stand on a golden seal. Let him aim. Move when it locks.',
  dialogue: '"Late again. I shall have to make an example of you."',
  actionLabel: 'RING THE BELL', showAction: true, actionRequested: false,
  result: 'THE LAST CHIME', subResult: 'A short, crooked fairy tale.', showResult: false,
  statusColor: { r: 0.91, g: 0.73, b: 0.43, a: 1 }
}
type UiAction = { state: State; props: Parameters<typeof BellHud>[0] }
/** @ui-action */
function begin({ state }: UiAction) { state.actionRequested = true }
/** @ui-action */
function toggleMusic({ state }: UiAction) { state.musicRequested = true }
export function BellHud(props: {}) {
  const musicButton = useInteraction({
    base: { uiTransform: { width: 160, height: 38, justifyContent: 'center', alignItems: 'center' }, uiBackground: { color: { r: 0.18, g: 0.13, b: 0.23, a: 0.95 } } },
    hover: { uiBackground: { color: { r: 0.28, g: 0.21, b: 0.32, a: 1 } } },
    press: { uiBackground: { color: { r: 0.10, g: 0.07, b: 0.14, a: 1 } } }
  })
  const action = useInteraction({
    base: { uiTransform: { width: 290, height: 62, justifyContent: 'center', alignItems: 'center', borderRadius: 4 }, uiBackground: { color: { r: 0.86, g: 0.65, b: 0.36, a: 1 } } },
    hover: { uiBackground: { color: { r: 0.97, g: 0.79, b: 0.49, a: 1 } } },
    press: { uiBackground: { color: { r: 0.70, g: 0.49, b: 0.26, a: 1 } } },
    active: { uiTransform: { display: 'none' } }
  }, state.showAction !== true)
  const result = useInteraction({
    base: { uiTransform: { width: 780, height: 300, padding: 20, flexDirection: 'column', alignItems: 'center' }, uiBackground: { color: { r: 0.09, g: 0.065, b: 0.13, a: 0.96 } } },
    active: { uiTransform: { display: 'none' } }
  }, state.showResult !== true)
  return (
    <UiEntity uiTransform={{ width: '100%', height: '100%' }}>
      <UiEntity uiTransform={{ width: '100%', height: '100%', positionType: 'absolute' }} uiBackground={{ color: state.veilColor }} />
      <UiEntity uiTransform={{ width: '100%', height: 12, positionType: 'absolute', position: { top: 0 } }} uiBackground={{ color: state.hurtColor }} />
      <UiEntity uiTransform={{ width: '100%', height: 12, positionType: 'absolute', position: { bottom: 0 } }} uiBackground={{ color: state.hurtColor }} />
      <UiEntity uiTransform={{ width: 12, height: '100%', positionType: 'absolute', position: { left: 0 } }} uiBackground={{ color: state.hurtColor }} />
      <UiEntity uiTransform={{ width: 12, height: '100%', positionType: 'absolute', position: { right: 0 } }} uiBackground={{ color: state.hurtColor }} />
      <UiEntity uiTransform={{ width: '100%', height: 42, positionType: 'absolute', position: { top: '21%' }, justifyContent: 'center' }}>
        <Label value={state.feedback} fontSize={26} textAlign="middle-center" textWrap="nowrap" color={{ r: 1, g: 0.80, b: 0.57, a: 1 }} uiTransform={{ width: 680, height: 42 }} />
      </UiEntity>
      <UiEntity uiTransform={{ width: 780, height: 125, positionType: 'absolute', position: { top: 32, left: '29%' }, flexDirection: 'column', alignItems: 'center' }}>
        <Label value="THE LAST CHIME" font="serif" fontSize={34} textAlign="middle-center" textWrap="nowrap" color={{ r: 1, g: 0.94, b: 0.82, a: 1 }} uiTransform={{ width: 780, height: 48 }} />
        <Label value={state.status} fontSize={18} textAlign="middle-center" textWrap="nowrap" color={state.statusColor} uiTransform={{ width: 780, height: 28 }} />
        <Label value={state.sealText} fontSize={19} textAlign="middle-center" textWrap="nowrap" color={{ r: 0.84, g: 0.78, b: 0.70, a: 1 }} uiTransform={{ width: 780, height: 28 }} />
      </UiEntity>
      <UiEntity uiTransform={{ width: 210, height: 148, positionType: 'absolute', position: { right: 36, top: 38 }, flexDirection: 'column' }} uiBackground={{ color: { r: 0.10, g: 0.075, b: 0.14, a: 0.92 } }}>
        <Label value={state.clock} font="monospace" fontSize={30} textAlign="middle-center" textWrap="nowrap" color={{ r: 1, g: 0.94, b: 0.82, a: 1 }} uiTransform={{ width: 210, height: 46 }} />
        <Label value={state.health} fontSize={17} textAlign="middle-center" textWrap="nowrap" color={state.healthColor} uiTransform={{ width: 210, height: 32 }} />
        <Label value={state.score} fontSize={22} textAlign="middle-center" textWrap="nowrap" color={{ r: 1, g: 0.88, b: 0.59, a: 1 }} uiTransform={{ width: 210, height: 34 }} />
        <Label value={state.best} fontSize={15} textAlign="middle-center" textWrap="nowrap" color={{ r: 0.76, g: 0.83, b: 0.72, a: 1 }} uiTransform={{ width: 210, height: 28 }} />
      </UiEntity>
      <UiEntity uiTransform={{ width: 160, height: 38, positionType: 'absolute', position: { right: 36, top: 200 } }}>
        <UiEntity {...musicButton} onMouseDown={() => toggleMusic({ state, props })}>
          <Label value={state.musicLabel} fontSize={17} textAlign="middle-center" textWrap="nowrap" color={{ r: 0.92, g: 0.82, b: 0.65, a: 1 }} uiTransform={{ width: 160, height: 38 }} />
        </UiEntity>
      </UiEntity>
      <UiEntity uiTransform={{ width: '100%', height: 300, positionType: 'absolute', position: { top: '28%' }, alignItems: 'center', justifyContent: 'center' }}>
        <UiEntity {...result}>
          <Label value={state.result} font="serif" fontSize={30} textAlign="middle-center" textWrap="nowrap" color={{ r: 1, g: 0.88, b: 0.65, a: 1 }} uiTransform={{ width: 740, height: 52 }} />
          <Label value={state.subResult} fontSize={20} textAlign="middle-center" textWrap="wrap" color={{ r: 0.89, g: 0.84, b: 0.78, a: 1 }} uiTransform={{ width: 740, height: 44 }} />
          <Label value={state.resultScore} fontSize={36} textAlign="middle-center" textWrap="nowrap" color={{ r: 1, g: 0.82, b: 0.46, a: 1 }} uiTransform={{ width: 740, height: 50 }} />
          <Label value={state.scoreDetails} fontSize={19} textAlign="middle-center" textWrap="wrap" color={{ r: 0.85, g: 0.82, b: 0.78, a: 1 }} uiTransform={{ width: 740, height: 66 }} />
          <Label value={state.best} fontSize={18} textAlign="middle-center" textWrap="nowrap" color={{ r: 0.70, g: 0.87, b: 0.74, a: 1 }} uiTransform={{ width: 740, height: 28 }} />
        </UiEntity>
      </UiEntity>
      <UiEntity uiTransform={{ width: '100%', height: 190, positionType: 'absolute', position: { bottom: 26 }, flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end' }}>
        <Label value={state.dialogue} font="serif" fontSize={24} textAlign="middle-center" textWrap="wrap" color={{ r: 1, g: 0.91, b: 0.73, a: 1 }} uiTransform={{ width: '86%', height: 42 }} />
        <Label value={state.objective} fontSize={20} textAlign="middle-center" textWrap="wrap" color={{ r: 0.91, g: 0.88, b: 0.85, a: 1 }} uiTransform={{ width: '86%', height: 42 }} />
        <UiEntity {...action} onMouseDown={() => begin({ state, props })}>
          <Label value={state.actionLabel} fontSize={21} textAlign="middle-center" textWrap="nowrap" color={{ r: 0.12, g: 0.08, b: 0.15, a: 1 }} uiTransform={{ width: '100%', height: '100%' }} />
        </UiEntity>
        <Label value="WASD: MOVE   |   SPACE: JUMP   |   E: START / UNWIND   |   F: CAMERA   |   ESC: CURSOR" fontSize={15} textAlign="middle-center" textWrap="nowrap" color={{ r: 0.66, g: 0.63, b: 0.69, a: 1 }} uiTransform={{ width: '95%', height: 28 }} />
      </UiEntity>
    </UiEntity>
  )
}
