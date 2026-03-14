# hubai

Hub AI — AI-powered CLI with plugin marketplace.

## Installation

```bash
npm install -g .
```

## Plugin Marketplace

### Add a source

```bash
hubai plugin marketplace add huggingface/skills
```

### Browse available plugins

```bash
hubai plugin marketplace browse
```

### Install a plugin

```bash
hubai plugin install hf-cli@huggingface/skills
```

### List installed plugins

```bash
hubai plugin list-installed
```

### Uninstall a plugin

```bash
hubai plugin uninstall hf-cli
```

## HuggingFace Skills (`huggingface/skills`)

The `huggingface/skills` source provides three plugins:

| Plugin | Description |
|--------|-------------|
| `hf-cli` | HuggingFace Hub CLI — browse, download, upload models/datasets/spaces |
| `hf-inference` | Run inference on HuggingFace models via the Inference API |
| `hf-spaces` | Manage and deploy HuggingFace Spaces |

### hf-cli commands (after installing)

```bash
hubai hf login                        # Authenticate with HuggingFace Hub
hubai hf whoami                       # Show logged-in user
hubai hf search <query>               # Search models/datasets/spaces
hubai hf model info <modelId>         # Show model info
hubai hf model download <modelId>     # Download a model
hubai hf dataset info <datasetId>     # Show dataset info
hubai hf dataset download <datasetId> # Download a dataset
hubai hf space list                   # List your spaces
hubai hf cache                        # Show cache info
```

### Quick start

```bash
# 1. Add the HuggingFace skills source
hubai plugin marketplace add huggingface/skills

# 2. Install hf-cli
hubai plugin install hf-cli@huggingface/skills

# 3. Authenticate
hubai hf login

# 4. Start using
hubai hf search "llama" --type model --limit 5
hubai hf model info meta-llama/Llama-2-7b-hf
```
