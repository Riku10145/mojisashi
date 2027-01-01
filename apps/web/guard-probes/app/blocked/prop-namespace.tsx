// stopped-by: local/jsx
export const Leak = (props: { html: string }) => <p prop:innerHTML={props.html} />;
