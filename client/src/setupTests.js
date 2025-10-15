// jest-dom adds custom jest matchers for asserting on DOM nodes.
// allows you to do things like:
// expect(element).toHaveTextContent(/react/i)
// learn more: https://github.com/testing-library/jest-dom
import "@testing-library/jest-dom";

// Mock ResizeObserver for Jest environments.
// JSDOM, the DOM implementation used by Jest, does not support ResizeObserver,
// which is a dependency of the `recharts` library. This polyfill ensures that
// components using `recharts` can be tested without crashing.
// This can be removed if/when JSDOM adds support for ResizeObserver.
// See: https://github.com/jsdom/jsdom/issues/3368
global.ResizeObserver = require("resize-observer-polyfill");

// Mock TextEncoder for Jest environments.
// JSDOM does not support TextEncoder, which may be required by some libraries.
// This polyfill ensures that any code relying on TextEncoder can run in tests.
global.TextEncoder = require("util").TextEncoder;
