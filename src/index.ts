import type { Environment, IInkdropPlugin } from '@inkdropapp/types'
import { CompositeDisposable } from 'event-kit'
import { actions } from 'inkdrop'

import { createRulersExtension, type Ruler } from './rulers-extension'

type RulersExtension = ReturnType<typeof createRulersExtension>[]

class InkdropPlugin implements IInkdropPlugin {
  private disposables: CompositeDisposable | null = null
  private extension: RulersExtension | null = null

  activate(env: Environment) {
    this.extension = this.buildExtension(env)
    env.store.dispatch(actions.mde.addExtension(this.extension))

    // A disposed CompositeDisposable ignores new disposables, so create a new one each time the
    // plugin is activated.
    const reload = () => this.reload(env)
    this.disposables = new CompositeDisposable(
      env.config.onDidChange('rulers.columns', reload),
      env.config.onDidChange('rulers.colors', reload),
      env.config.onDidChange('rulers.lineStyles', reload)
    )
  }

  deactivate(env: Environment) {
    this.disposables?.dispose()
    this.disposables = null
    if (this.extension) {
      env.store.dispatch(actions.mde.removeExtension(this.extension))
      this.extension = null
    }
  }

  reload(env: Environment) {
    if (this.extension) {
      env.store.dispatch(actions.mde.removeExtension(this.extension))
    }
    this.extension = this.buildExtension(env)
    env.store.dispatch(actions.mde.addExtension(this.extension))
  }

  buildExtension(env: Environment): RulersExtension {
    const columns = this.parseCSVSetting(env.config.get<string>('rulers.columns'))
    const colors = this.parseCSVSetting(env.config.get<string>('rulers.colors'))
    const lineStyles = this.parseCSVSetting(env.config.get<string>('rulers.lineStyles'))

    const rulers: Ruler[] = columns.map((col, i) => ({
      column: parseInt(col, 10),
      color: colors[i] || '',
      lineStyle: lineStyles[i] || 'solid'
    }))

    return [createRulersExtension(rulers)]
  }

  parseCSVSetting(setting: string | undefined): string[] {
    if (!setting) return []
    return setting
      .split(',')
      .map(s => s.trim())
      .filter(Boolean)
  }
}

export default new InkdropPlugin()
