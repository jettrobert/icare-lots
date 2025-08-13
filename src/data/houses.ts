export type House = {
    id: string;
    name: string;
    basePriceBrl: number;
    options: {
      group: string;
      multi?: boolean;
      choices: { id: string; label: string; deltaBrl: number }[];
    }[];
  };
  
  export const HOUSES: House[] = [
    {
      id: "beach-a",
      name: "Beach A",
      basePriceBrl: 480000,
      options: [
        { group: "Bedrooms", choices: [
          { id:"br2", label:"2 BR", deltaBrl:0 },
          { id:"br3", label:"3 BR", deltaBrl:65000 }
        ]},
        { group: "Add-ons", multi:true, choices: [
          { id:"solar", label:"Solar",       deltaBrl:18000 },
          { id:"pool",  label:"Plunge pool", deltaBrl:35000 }
        ]}
      ]
    },
    {
      id: "beach-b",
      name: "Beach B",
      basePriceBrl: 520000,
      options: [
        { group: "Bedrooms", choices: [
          { id:"br2", label:"2 BR", deltaBrl:0 },
          { id:"br3", label:"3 BR", deltaBrl:70000 }
        ]},
        { group: "Finish", choices: [
          { id:"std", label:"Standard", deltaBrl:0 },
          { id:"prem",label:"Premium",  deltaBrl:42000 }
        ]}
      ]
    }
  ];
  