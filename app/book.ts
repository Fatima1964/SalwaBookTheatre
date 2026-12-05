export const pages = [
  {
    number: 2, title: "The soccer game", art: "neighborhood",
    alt: "Alex and his three friends play soccer beside the cottages at the edge of the forest.",
    paragraphs: [
      "Once upon a time, in a quiet neighborhood, there were four boys. Their names were Alex, Max, Leo, and Theo.",
      "Every day, they played soccer near the dangerous forest. As Max was passing the ball to Alex, he kicked it too hard. It went into the forest, so Alex ran after it."
    ]
  },
  {
    number: 3, title: "Into the forest", art: "lost",
    alt: "In his red shirt, Alex searches among the ferns where two forest paths meet.",
    paragraphs: [
      "Alex ran into the forest to get the ball, but he couldn’t find it. He got lost inside the forest and couldn’t find his way out."
    ]
  },
  {
    number: 4, title: "A call for help", art: "calling",
    alt: "Alex cups his hands around his mouth and calls out between the tall trees.",
    paragraphs: [
      "Alex was lost in the forest. He was very scared and didn’t know what to do. He looked around and shouted, “Help! Is anyone there?”",
      "He hoped someone would hear him and help him find his way home."
    ]
  },
  {
    number: 5, title: "Amazing superpowers", art: "friends",
    alt: "Alex finds his three friends. One floats, another begins to disappear, and the third races along the path.",
    paragraphs: [
      "Suddenly, Alex saw his friends in the forest. He ran towards them and told them he was lost. His friends were happy to see him.",
      "Then they discovered that they had amazing superpowers! One could fly, another could become invisible, and the last one could run very fast. They were excited to use their powers to help others."
    ]
  },
  {
    number: 6, title: "A promise to help", art: "promise",
    alt: "The three friends walk together along a sunlit path leading out of the forest.",
    paragraphs: [
      "Finally, the three friends walked out of the forest together. They were happy and excited about their new superpowers.",
      "They promised to always help each other and use their powers to do good things. It was an adventure they would never forget."
    ]
  }
];

export function isStoryPage(id: string) {
  return pages.some(page => String(page.number) === id);
}
