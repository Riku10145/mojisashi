import { createRouter } from "@solidjs/router";
import { render } from "@solidjs/web";
import App from "./App";

const Router = createRouter({ routes: [{ path: "/", component: App }] });

render(() => <Router />, document.body);
