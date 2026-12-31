// Public entry point of the feature module layer.
export {
  MODULES,
  MODULE_KEYS,
  defaultModuleStates,
  resolveModuleEnabled,
  isModuleEditable,
  moduleForPath,
} from './catalog'
export type {
  ModuleDescriptor,
  ModuleKey,
  ModulePolicy,
  ModulePolicyItem,
} from './catalog'
