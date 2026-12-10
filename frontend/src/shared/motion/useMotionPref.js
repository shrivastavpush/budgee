import { useSyncExternalStore } from 'react'
import { getMotionPref, setMotionPref, subscribeMotion } from './motion'

export const useMotionPref = () => [
  useSyncExternalStore(subscribeMotion, getMotionPref),
  setMotionPref,
]
