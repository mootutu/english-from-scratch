import { Component } from 'react'
import { downloadBackup } from '../lib/backup'
import { clear as clearRecordings } from '../lib/recordings'
import { resetAll } from '../lib/storage'

/**
 * Catches render errors so a bad piece of data never leaves a blank page.
 * Offers the ways out that work without the rest of the app: export, settings, reset.
 * Props: resetKey — when it changes (e.g. the route), the boundary tries rendering again.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null, key: props.resetKey }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  static getDerivedStateFromProps(props, state) {
    if (props.resetKey !== state.key) return { error: null, key: props.resetKey }
    return null
  }

  componentDidCatch(error) {
    console.error(error)
  }

  exportData = () => {
    downloadBackup().catch(() => {})
  }

  goSettings = (e) => {
    e.preventDefault()
    window.location.hash = '#/settings'
    this.setState({ error: null })
  }

  reset = async () => {
    const sure = window.confirm('要清空所有学习记录和录音、重新开始吗？清空以后无法恢复，建议先导出备份。')
    if (!sure) return
    resetAll()
    await clearRecordings().catch(() => false)
    window.location.reload()
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="container section">
        <div className="notice notice--warn" role="alert">
          <div>
            <p>
              <strong>页面出错了。</strong>可能是学习记录里有读不懂的数据。可以先导出一份备份，再去设置里导入一份正常的备份，或者清空记录重新开始。
            </p>
            <div className="btn-row">
              <button type="button" className="btn btn--primary btn--sm" onClick={this.exportData}>
                导出备份
              </button>
              <a className="btn btn--sm" href="#/settings" onClick={this.goSettings}>
                去设置
              </a>
              <button type="button" className="btn btn--ghost btn--sm" onClick={this.reset}>
                清空记录
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }
}
