# React Components Usage Guide

This document provides an overview and best practices for using React components in the Quaggan-Wheel-of-Fortune project.

## Table of Contents
- [Component Structure](#component-structure)
- [Component Location](#component-location)
- [Naming Conventions](#naming-conventions)
- [Props and State](#props-and-state)
- [Styling](#styling)
- [Reusability](#reusability)
- [Testing](#testing)
- [Common Patterns](#common-patterns)
- [Example](#example)

---

## Component Structure
- Each component should be placed in its own file under `src/components/`.
- Use functional components with hooks (e.g., `useState`, `useEffect`) unless class components are required.
- Export the component as the default export.

## Component Location
- Store shared UI components in `src/components/`.
- Organize feature-specific components in subfolders if needed.

## Naming Conventions
- Use PascalCase for component names and filenames (e.g., `ItemSelectWindow.jsx`).
- Name props in camelCase.

## Props and State
- Use props to pass data and callbacks to child components.
- Use state for local, component-specific data.
- Document required and optional props in a comment above the component.

## Styling
- Use CSS modules or import CSS files (e.g., `App.css`, `index.css`).
- Prefer className over inline styles for maintainability.

## Reusability
- Keep components focused and reusable.
- Avoid duplicating logic; extract shared logic into hooks or utility functions in `src/hooks/` or `src/utils/`.

## Testing
- Place tests in `src/__tests__/` or alongside components as `ComponentName.test.jsx`.
- Use Jest and React Testing Library for unit and integration tests.

## Common Patterns
- Use controlled components for form inputs.
- Use context for global state (see `src/context/`).
- Use effect hooks for side effects (e.g., data fetching).

## Example
```jsx
// src/components/ExampleComponent.jsx
import React, { useState } from 'react';
import './ExampleComponent.css';

/**
 * ExampleComponent
 * @param {string} title - The title to display (required)
 * @param {function} onClick - Callback for button click (optional)
 */
function ExampleComponent({ title, onClick }) {
  const [count, setCount] = useState(0);

  return (
    <div className="example-component">
      <h2>{title}</h2>
      <button onClick={() => { setCount(count + 1); onClick && onClick(); }}>
        Clicked {count} times
      </button>
    </div>
  );
}

export default ExampleComponent;
```

---

For more details, see the [React documentation](https://react.dev/learn) and the project's `README.md`.
