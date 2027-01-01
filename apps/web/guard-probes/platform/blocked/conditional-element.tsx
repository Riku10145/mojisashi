// stopped-by: local/jsx
export const Message = (props: { text: string }) => (
  <div>{props.text !== "" && <p>{props.text}</p>}</div>
);
