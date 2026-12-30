import React from 'react'
import {Link,NavLink} from 'react-router-dom'
import {screens} from '../suite/catalog'
import {links} from './pages'
import Icon from '../components/Icon'

export function Footer() {
  return <footer className="page mx-auto site-footer">
    <div><Icon name="shield" size={17}/> Free tools · Files stay on your device</div>
    <nav aria-label="Site links">
      <NavLink to="/alltools" end>All tools</NavLink>
      {[...links,...screens.slice(1)].map(page=><NavLink key={page.path} to={page.path}>{page.label}</NavLink>)}
    </nav>
  </footer>
}

// A missing page chunk should give the visitor a way back, even offline.
export class LoadError extends React.Component {
  state={failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  render(){
    if(!this.state.failed)return this.props.children
    return <section className="launch-error glass" role="alert">
      <h1>We couldn’t open this page</h1>
      <p>Reconnect or restart the local server and try again. Reloading clears unsaved work in this tab.</p>
      <button className="secondary" onClick={()=>location.reload()}>Reload</button>
      <Link className="plain" to="/">All tools</Link>
    </section>
  }
}
