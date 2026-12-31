// stopped-by: local/browser
export const held: object[] = [];

export const Box = () => (
  <label>
    文章
    <textarea
      ref={(box) => {
        held.push(box);
      }}
    />
  </label>
);
