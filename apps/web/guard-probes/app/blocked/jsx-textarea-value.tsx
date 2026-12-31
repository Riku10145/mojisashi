// stopped-by: local/jsx
export const Leak = (props: { onText: (text: string) => void }) => (
  <textarea
    onInput={(event) => {
      props.onText(event.currentTarget.value);
    }}
  />
);
