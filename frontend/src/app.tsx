import { Component, PropsWithChildren } from 'react'
import { AuthProvider } from './store/auth'
import styles from './app.module.scss'

class App extends Component<PropsWithChildren> {
  componentDidMount() {}

  componentDidShow() {}

  componentDidHide() {}

  render() {
    return (
      <AuthProvider>
        {this.props.children}
      </AuthProvider>
    )
  }
}

export default App
