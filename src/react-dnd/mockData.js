export const mockTreeData = {
  leftTree: [
    {
      id: 'desk1',
      name: 'Trading Desk 1',
      type: 'Desk',
      children: [
        {
          id: 'subdesk1',
          name: 'Equity SubDesk',
          type: 'SubDesk',
          children: [
            {
              id: 'strategy1',
              name: 'Growth Strategy',
              type: 'Strategy',
              children: [
                {
                  id: 'substrategy1',
                  name: 'Large Cap Growth',
                  type: 'SubStrategy',
                  children: [
                    {
                      id: 'account1',
                      name: 'Apple Inc',
                      type: 'Account',
                    },
                    {
                      id: 'account2',
                      name: 'Microsoft Corp',
                      type: 'Account',
                    },
                  ],
                },
                {
                  id: 'substrategy2',
                  name: 'Small Cap Growth',
                  type: 'SubStrategy',
                  children: [
                    {
                      id: 'account3',
                      name: 'Tesla Inc',
                      type: 'Account',
                    },
                  ],
                },
              ],
            },
            {
              id: 'strategy2',
              name: 'Value Strategy',
              type: 'Strategy',
              children: [
                {
                  id: 'substrategy3',
                  name: 'Deep Value',
                  type: 'SubStrategy',
                  children: [
                    {
                      id: 'account4',
                      name: 'Berkshire Hathaway',
                      type: 'Account',
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ],
  rightTree: [
    {
      id: 'desk2',
      name: 'Trading Desk 2',
      type: 'Desk',
      children: [
        {
          id: 'subdesk2',
          name: 'Fixed Income SubDesk',
          type: 'SubDesk',
          children: [
            {
              id: 'strategy3',
              name: 'Bond Strategy',
              type: 'Strategy',
              children: [
                {
                  id: 'substrategy4',
                  name: 'Corporate Bonds',
                  type: 'SubStrategy',
                  children: [
                    {
                      id: 'account5',
                      name: 'Goldman Sachs',
                      type: 'Account',
                    },
                    {
                      id: 'account6',
                      name: 'JPMorgan Chase',
                      type: 'Account',
                    },
                  ],
                },
                {
                  id: 'substrategy5',
                  name: 'Government Bonds',
                  type: 'SubStrategy',
                  children: [
                    {
                      id: 'account7',
                      name: 'US Treasury',
                      type: 'Account',
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          id: 'subdesk3',
          name: 'Commodities SubDesk',
          type: 'SubDesk',
          children: [
            {
              id: 'strategy4',
              name: 'Metals Strategy',
              type: 'Strategy',
              children: [
                {
                  id: 'substrategy6',
                  name: 'Precious Metals',
                  type: 'SubStrategy',
                  children: [
                    {
                      id: 'account8',
                      name: 'Gold ETF',
                      type: 'Account',
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};