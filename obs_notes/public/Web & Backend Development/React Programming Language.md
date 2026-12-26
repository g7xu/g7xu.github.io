**Summary**: React fundamentals — function components, props and state, hooks, the virtual DOM, routing, and state management (Context, Redux Toolkit).

**Last updated**: 2026-12-25

---

React is a JavaScript **library** for building user interfaces out of components.

# Why React?

- **Declarative**: you describe what the UI looks like for a given state, and React works out the DOM changes. `UI = f(state)`
- **Component-based**: each part of the page is a function that can be reused and tested on its own
- Common use: a **Single-Page Application (SPA)**, one HTML page whose content is swapped by JavaScript

# App Setup

```bash
npm create vite@latest my-app -- --template react
cd my-app && npm install && npm run dev
```

- **Vite** is a build tool: a fast dev server plus a production bundler. Good for learning and for SPAs
- For a full production app, the React team suggests a framework such as **Next.js** or **React Router**, which adds routing, data loading and server rendering
- **Create React App** is deprecated for new projects (February 2025)

```
index.html          the single HTML page, contains <div id="root">
   ↓
src/main.jsx        connects React to #root
   ↓
src/App.jsx         root component
```

# Components, JSX and Props

```jsx
function Greeting({ name }) {
  return <h1>Hello, {name}!</h1>;
}

<Greeting name="Ada" />
```

- A component is a function with a **capitalized name** that returns JSX
- **JSX** is HTML-like syntax inside JavaScript
  - one root element per component; `<> </>` groups without adding a DOM node
  - `{}` holds any JavaScript expression
  - attributes are camelCase: `className`, `onClick`
- **Props** are data passed from parent to child. They are read-only for the child; to change something, the child calls a function the parent passed down

# How Rendering Works

A component re-renders when **its own state changes**, **its parent re-renders**, or **a context it reads changes**. A parent's re-render reaches its children even if their props are the same.

1. React calls the component to get a new description of the UI (the **virtual DOM**)
2. It compares that with the previous one (**reconciliation**)
3. It applies only the differences to the real DOM

So a re-render is not a DOM update: if the output is the same, the DOM is left alone.

**Keys in lists**: a `key` tells React which item is which between renders. Without stable keys it matches children by position, so inserting at the top makes every row look changed. Use an id from the data; an array index has the same problem as no key when items are inserted, removed or reordered.

# Hooks

Functions starting with `use` that give a component state and other React features. Call them only at the top level of a component or another hook, never inside a condition or loop: React matches hooks to their stored values by call order.

## useState()

```jsx
const [count, setCount] = useState(0);      // 0 is used on the first render only

setCount(prev => prev + 1);                  // updater: safe when the new value depends on the old
setUser(prev => ({ ...prev, name: "Ada" })); // copy, never mutate
```

- Setting state schedules a new render; `count` keeps its old value in the current one
- React skips the update if the new value is identical (`Object.is`). That is why mutating an object in place does not work: it is still the same object

## useEffect()

Synchronizes a component with something **outside React**: a subscription, a timer, a browser API.

```jsx
useEffect(() => {
  const id = setInterval(() => setSeconds(s => s + 1), 1000);
  return () => clearInterval(id);            // cleanup
}, []);
```

| Dependency array | Effect runs after |
|---|---|
| none | every render |
| `[]` | the first render |
| `[value]` | the first render and any render where `value` changed |

- **Cleanup** runs before the next run of the effect and when the component unmounts
- In development, Strict Mode runs setup → cleanup → setup once extra, to expose a missing cleanup
- If a value can be computed from props or state, compute it during render; no effect needed
- For fetching, prefer the framework's loader or a library such as TanStack Query: they handle caching and out-of-order responses

## useReducer()

Moves update logic out of the component. Useful when several actions change the same state.

```jsx
function reducer(state, action) {
  switch (action.type) {
    case "add_todo":
      return [...state, action.payload];
    default:
      return state;
  }
}

const [todos, dispatch] = useReducer(reducer, []);
dispatch({ type: "add_todo", payload: "Buy milk" });
```

A reducer is **pure**: no mutation, no side effects, returns the next state.

## useRef()

Holds a value that persists across renders but does **not** trigger one when it changes. Mostly used to reach a DOM element.

```jsx
const inputRef = useRef(null);
<input ref={inputRef} />
inputRef.current.focus();   // in an event handler or effect, not during render
```

## Custom hooks

A function that calls other hooks, to share logic between components. Each caller gets its own state.

# Optimization

- `useMemo(() => sort(list), [list])` — cache a computed value
- `useCallback(fn, [])` — cache a function, so its identity stays the same between renders
- `memo(Component)` — skip re-rendering when the props are unchanged. Needs the two above if props are objects or functions, since a new object is never identical to the old one
- **React Compiler** adds this memoization automatically; with it, write these by hand only where you need precise control
- **Lazy loading**: download a component's code only when it is first shown

```jsx
const About = lazy(() => import('./About'));

<Suspense fallback={<p>Loading...</p>}>
  <About />
</Suspense>
```

# Controlled vs. Uncontrolled Inputs

| | Controlled | Uncontrolled |
|---|---|---|
| Value lives in | React state | the DOM |
| Code | `<input value={email} onChange={e => setEmail(e.target.value)} />` | `<input ref={inputRef} />` |
| Good for | live validation, dependent fields | simple forms read once on submit |

# React Router

Maps URLs to components without a full page reload.

```jsx
import { BrowserRouter, Routes, Route } from 'react-router';

const App = () => (
  <BrowserRouter>
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/users/:id" element={<User />} />
    </Routes>
  </BrowserRouter>
);
```

- `<Link to="...">` — navigate without refreshing; `<NavLink>` also knows when it is active
- `<Outlet />` — where a parent route renders its child route
- `useParams()` — values from the URL, here `id`
- `useNavigate()` — navigate from code; `useLocation()` — the current location

# Sharing State

**Prop drilling**: passing props through components that do not use them, only to reach a deep child. Try in this order:

1. Keep state in the closest common parent
2. **Context** for values many components read and that change rarely: theme, current user
3. A store such as **Redux** for state that is large, changes often, and is updated from many places

## Context

```jsx
import { createContext, useContext, useState } from 'react';

const UserContext = createContext(null);

function App() {
  const [user, setUser] = useState({ name: "Jane", age: 20 });
  const increaseAge = () => setUser(prev => ({ ...prev, age: prev.age + 1 }));

  return (
    <UserContext value={{ user, increaseAge }}>
      <Profile />
    </UserContext>
  );
}

function Profile() {
  const { user, increaseAge } = useContext(UserContext);
  return <button onClick={increaseAge}>{user.name} is {user.age}</button>;
}
```

- Before React 19 the provider is written `<UserContext.Provider value={...}>`
- Every component that reads a context re-renders when its value changes

## Redux

Keeps global state in one **store**, outside the component tree.

- **Single source of truth**: one store holds the state
- **State is read-only**: the only way to change it is to dispatch an action, `{ type, payload }`
- **Changes are pure functions**: a reducer takes the current state and an action and returns the next state

`component dispatches action → reducer computes next state → store updates → subscribed components re-render`

Because every change is a recorded action, Redux DevTools can list them and step back through time.

> **Cross-domain echo:** the Python agent framework **LangGraph** borrows this exact reducer idea for merging graph-state updates, and its checkpoint **time travel** mirrors Redux DevTools.

**Redux Toolkit** is the standard way to write Redux. `createSlice` generates the action creators, and lets a reducer look like it mutates: the Immer library turns the change into a new object.

```jsx
import { configureStore, createSlice } from '@reduxjs/toolkit';
import { Provider, useDispatch, useSelector } from 'react-redux';

const accountSlice = createSlice({
  name: 'account',
  initialState: { balance: 0 },
  reducers: {
    deposited(state, action) {
      state.balance += action.payload;
    },
  },
});
const { deposited } = accountSlice.actions;

const store = configureStore({ reducer: { account: accountSlice.reducer } });

function BankAccount() {
  const balance = useSelector(state => state.account.balance);
  const dispatch = useDispatch();
  return <button onClick={() => dispatch(deposited(100))}>Balance: {balance}</button>;
}

const App = () => (
  <Provider store={store}>
    <BankAccount />
  </Provider>
);
```

- `useSelector` subscribes the component to the store and re-renders it only when the selected value changes
- So select the smallest value you need; returning a new object each time defeats the check

# Legacy: Class Components

Still supported, not recommended for new code. Worth recognizing in older codebases, and an error boundary still has to be a class.

```jsx
class Counter extends React.Component {
  state = { count: 0 };
  increment = () => this.setState(prev => ({ count: prev.count + 1 }));

  render() {
    return <button onClick={this.increment}>{this.props.label}: {this.state.count}</button>;
  }
}
```

| Class | Function equivalent |
|---|---|
| `this.state`, `this.setState` | `useState` |
| `componentDidMount`, `componentDidUpdate`, `componentWillUnmount` | `useEffect` and its cleanup |
| `shouldComponentUpdate` | `memo` |

`increment` is an arrow function so that `this` stays bound to the component when React calls it as an event handler.
